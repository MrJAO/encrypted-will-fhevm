// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64, ebool} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";

/// @title EncryptedWill
/// @notice Full-featured encrypted will contract using Zama FHE handles.
/// - Stores encrypted amounts/unlockTimes (euint64) using FHE.fromExternal(...)
/// - Escrow APIs (explicit deposit): escrowERC20 / escrowERC721
/// - Request/callback claim flow: requestClaimToken + callbackClaimToken
/// - Dead-man switch: checkIn + time-based checks via FHE comparisons
contract EncryptedWill is SepoliaConfig {
    // --- State ---
    address public immutable willMaker;
    euint64 public immutable gracePeriod;
    euint64 public lastCheckIn;
    bool public paused;

    struct TokenWill {
        address token;       // ERC20 or ERC721 contract (address(0) reserved)
        euint64 amount;      // encrypted amount or encrypted tokenId
        euint64 unlockTime;  // encrypted unlock time
        bool claimed;
        bool isNFT;
        uint256 escrowedId;  // for NFTs if escrowed by willMaker
    }

    struct WillPackage {
        TokenWill[] tokens;
        string ipfsHash;
        bool packageClaimed;
        bool immediate;
    }

    mapping(address => WillPackage) public wills;

    // Explicit escrow bookkeeping (deposited plaintext assets)
    // receiver => token => amount
    mapping(address => mapping(address => uint256)) public erc20Escrow;
    // receiver => token => tokenId (0 == none)
    mapping(address => mapping(address => uint256)) public erc721Escrow;

    // Async request bookkeeping
    mapping(uint256 => address) public requestReceiver;
    mapping(uint256 => uint256) public requestTokenIndex;
    uint256 public nextRequestId;

    // Events
    event WillCreated(address indexed receiver, address indexed token, string ipfsHash);
    event CheckIn(address indexed willMaker);
    event ClaimRequested(uint256 indexed requestId, address indexed receiver, uint256 tokenIndex);
    event WillClaimed(address indexed receiver, address indexed token, uint256 amountOrId);
    event WillPackageClaimed(address indexed receiver, string ipfsHash);
    event Paused();
    event Unpaused();
    event Cancelled();

    modifier onlyWillMaker() {
        require(msg.sender == willMaker, "Not willMaker");
        _;
    }

    modifier notPaused() {
        require(!paused, "Paused");
        _;
    }

    constructor() {
        willMaker = msg.sender;
        gracePeriod = FHE.asEuint64(30 days);
        lastCheckIn = FHE.asEuint64(0);

        // allow contract access to these handles
        FHE.allow(gracePeriod, address(this));
        FHE.allow(lastCheckIn, address(this));
    }

    // ---------------------
    // WILL MAKER: create / escrow
    // ---------------------
    /// @notice Create or append will entries for a receiver.
    /// @dev Requires well-formed encrypted handles and their proofs.
    function createWillPackage(
        address receiver,
        address[] calldata tokens,
        externalEuint64[] calldata amounts,
        bytes[] calldata amountProofs,
        externalEuint64[] calldata unlockTimes,
        bytes[] calldata unlockTimeProofs,
        string calldata ipfsHash,
        bool immediate
    ) external onlyWillMaker notPaused {
        require(tokens.length == amounts.length && amounts.length == amountProofs.length, "Length mismatch");
        require(unlockTimes.length == unlockTimeProofs.length && tokens.length == unlockTimes.length, "Length mismatch");

        // append entries (do not delete prior tokens, to avoid wiping vested entries)
        for (uint256 i = 0; i < tokens.length; i++) {
            _addTokenWill(receiver, tokens[i], amounts[i], amountProofs[i], unlockTimes[i], unlockTimeProofs[i]);
        }

        wills[receiver].ipfsHash = ipfsHash;
        wills[receiver].packageClaimed = false;
        wills[receiver].immediate = immediate;
    }

    /// @dev Internal helper to add a token entry. Uses FHE.fromExternal to verify incoming handles.
    function _addTokenWill(
        address receiver,
        address token,
        externalEuint64 amount,
        bytes calldata amountProof,
        externalEuint64 unlockTime,
        bytes calldata unlockTimeProof
    ) internal {
        // Verify and convert external encrypted handles into on-chain handles
        euint64 encryptedAmount = FHE.fromExternal(amount, amountProof);
        euint64 encryptedUnlockTime = FHE.fromExternal(unlockTime, unlockTimeProof);

        bool isNft = _isERC721(token);
        uint256 escrowedId = 0;

        wills[receiver].tokens.push(TokenWill({
            token: token,
            amount: encryptedAmount,
            unlockTime: encryptedUnlockTime,
            claimed: false,
            isNFT: isNft,
            escrowedId: escrowedId
        }));

        // Grant decryption rights to receiver and contract (so relayers/contract may use handles later)
        FHE.allow(encryptedAmount, receiver);
        FHE.allow(encryptedUnlockTime, receiver);
        FHE.allow(encryptedAmount, address(this));
        FHE.allow(encryptedUnlockTime, address(this));

        emit WillCreated(receiver, token, wills[receiver].ipfsHash);
    }

    /// @notice Explicit ERC20 deposit for escrow. willMaker must approve this contract beforehand.
    function escrowERC20(address receiver, address token, uint256 amount) external onlyWillMaker notPaused {
        require(receiver != address(0), "Bad receiver");
        require(amount > 0, "Bad amount");
        IERC20(token).transferFrom(msg.sender, address(this), amount);
        erc20Escrow[receiver][token] += amount;
    }

    /// @notice Explicit ERC721 deposit for escrow. willMaker must approve the tokenId to this contract.
    function escrowERC721(address receiver, address token, uint256 tokenId) external onlyWillMaker notPaused {
        require(receiver != address(0), "Bad receiver");
        IERC721(token).transferFrom(msg.sender, address(this), tokenId);
        erc721Escrow[receiver][token] = tokenId;
    }

    /// @notice willMaker check-in with encrypted timestamp/proof
    function checkIn(
        externalEuint64 encryptedTimestamp,
        bytes calldata timestampProof
    ) external onlyWillMaker notPaused {
        lastCheckIn = FHE.fromExternal(encryptedTimestamp, timestampProof);
        FHE.allow(lastCheckIn, address(this));
        emit CheckIn(willMaker);
    }

    // ---------------------
    // RECEIVER: claimability and request flow
    // ---------------------
    /// @notice Returns encrypted boolean (ebool) indicating claimability and grants caller decryption permission.
    /// @dev Caller must provide a valid encrypted currentTime + proof.
    function isTokenClaimable(
        externalEuint64 currentTime,
        bytes calldata currentTimeProof,
        address receiver,
        uint256 tokenIndex
    ) public notPaused returns (ebool) {
        require(tokenIndex < wills[receiver].tokens.length, "Index OOB");
        TokenWill memory tokenWill = wills[receiver].tokens[tokenIndex];

        if (wills[receiver].immediate) {
            ebool alwaysTrue = FHE.asEbool(true);
            FHE.allow(alwaysTrue, msg.sender);
            return alwaysTrue;
        }

        euint64 encryptedCurrentTime = FHE.fromExternal(currentTime, currentTimeProof);

        // ensure contract can read/compare handles
        FHE.allow(encryptedCurrentTime, address(this));
        FHE.allow(tokenWill.unlockTime, address(this));
        FHE.allow(tokenWill.amount, address(this));

        ebool timeUnlocked = FHE.ge(encryptedCurrentTime, tokenWill.unlockTime);
        euint64 lastPlusGrace = FHE.add(lastCheckIn, gracePeriod);
        ebool deadManTriggered = FHE.ge(encryptedCurrentTime, lastPlusGrace);

        ebool result = FHE.and(timeUnlocked, deadManTriggered);
        FHE.allow(result, msg.sender);
        return result;
    }

    /// @notice Request a claim — returns a numeric requestId. Off-chain relayer/oracle should call callbackClaimToken with the decrypted plaintext.
    /// @dev Request stores mapping for later callback by oracle system.
    function requestClaimToken(
        externalEuint64 currentTime,
        bytes calldata currentTimeProof,
        uint256 tokenIndex
    ) external notPaused returns (uint256 requestId) {
        require(tokenIndex < wills[msg.sender].tokens.length, "Index OOB");
        TokenWill storage tokenWill = wills[msg.sender].tokens[tokenIndex];
        require(!tokenWill.claimed, "Already claimed");

        // Evaluate claimability (this will allow caller to decrypt the boolean)
        isTokenClaimable(currentTime, currentTimeProof, msg.sender, tokenIndex);

        // Create request id and record for callback
        requestId = ++nextRequestId;
        requestReceiver[requestId] = msg.sender;
        requestTokenIndex[requestId] = tokenIndex;

        emit ClaimRequested(requestId, msg.sender, tokenIndex);
    }

    /// @notice Oracle/Relayer callback. Deliver plaintext claimability and plaintext amount/id (uint64).
    /// @dev In production: verify oracle signatures (FHE.checkSignatures) before using decrypted data.
    function callbackClaimToken(
        uint256 requestId,
        bool decryptedClaimable,
        uint64 decryptedAmount,
        bytes[] memory /*signatures*/
    ) external notPaused {
        address receiver = requestReceiver[requestId];
        uint256 tokenIndex = requestTokenIndex[requestId];
        require(receiver != address(0), "Invalid request");

        TokenWill storage tokenWill = wills[receiver].tokens[tokenIndex];
        require(!tokenWill.claimed, "Already claimed");

        if (decryptedClaimable) {
            tokenWill.claimed = true;

            if (!tokenWill.isNFT) {
                // ERC20 release: use escrow mapping. decryptedAmount can be used to validate but we release entire escrowed amount for safety.
                uint256 escrowAmt = erc20Escrow[receiver][tokenWill.token];
                if (escrowAmt > 0) {
                    erc20Escrow[receiver][tokenWill.token] = 0;
                    IERC20(tokenWill.token).transfer(receiver, escrowAmt);
                    emit WillClaimed(receiver, tokenWill.token, escrowAmt);
                } else {
                    // If no escrow available, attempt best-effort transfer of decryptedAmount (may revert if contract lacks funds)
                    if (tokenWill.token != address(0) && decryptedAmount > 0) {
                        IERC20(tokenWill.token).transfer(receiver, uint256(decryptedAmount));
                        emit WillClaimed(receiver, tokenWill.token, uint256(decryptedAmount));
                    }
                }
            } else {
                // NFT release: prefer escrowedId if available, otherwise use decryptedAmount as tokenId
                uint256 tokenId = tokenWill.escrowedId != 0 ? tokenWill.escrowedId : uint256(decryptedAmount);
                require(tokenId != 0, "No tokenId");
                IERC721(tokenWill.token).transferFrom(address(this), receiver, tokenId);
                // clear recorded escrow
                if (tokenWill.escrowedId != 0) {
                    delete erc721Escrow[receiver][tokenWill.token];
                }
                emit WillClaimed(receiver, tokenWill.token, tokenId);
            }
        }

        // Clean up request metadata
        delete requestReceiver[requestId];
        delete requestTokenIndex[requestId];
    }

    // ---------------------
    // PACKAGE CLAIM
    // ---------------------
    function claimWillPackage(
        externalEuint64 currentTime,
        bytes calldata currentTimeProof
    ) external notPaused {
        WillPackage storage willPackage = wills[msg.sender];
        require(!willPackage.packageClaimed, "Package already claimed");
        require(willPackage.tokens.length > 0, "No will exists");

        if (!willPackage.immediate) {
            // this will allow msg.sender to decrypt the claim boolean for token 0
            isTokenClaimable(currentTime, currentTimeProof, msg.sender, 0);
        }

        willPackage.packageClaimed = true;
        emit WillPackageClaimed(msg.sender, willPackage.ipfsHash);
    }

    // ---------------------
    // ADMIN: pause / cancel
    // ---------------------
    function pause() external onlyWillMaker {
        paused = true;
        emit Paused();
    }

    function unpause() external onlyWillMaker {
        paused = false;
        emit Unpaused();
    }

    /// @notice Cancel and optionally refund escrow held under willMaker's own receiver entry.
    /// @param tokens ERC20 token addresses to refund
    /// @param nftTokens ERC721 token addresses to refund
    function cancelContract(address[] calldata tokens, address[] calldata nftTokens) external onlyWillMaker {
        for (uint256 i = 0; i < tokens.length; i++) {
            uint256 bal = erc20Escrow[willMaker][tokens[i]];
            if (bal > 0) {
                erc20Escrow[willMaker][tokens[i]] = 0;
                IERC20(tokens[i]).transfer(willMaker, bal);
            }
        }

        for (uint256 j = 0; j < nftTokens.length; j++) {
            uint256 tokenId = erc721Escrow[willMaker][nftTokens[j]];
            if (tokenId != 0) {
                delete erc721Escrow[willMaker][nftTokens[j]];
                IERC721(nftTokens[j]).transferFrom(address(this), willMaker, tokenId);
            }
        }

        paused = true;
        emit Cancelled();
    }

    // ---------------------
    // VIEW helpers
    // ---------------------
    function getIpfsHash(address receiver) external view returns (string memory) {
        return wills[receiver].ipfsHash;
    }

    function isImmediate(address receiver) external view returns (bool) {
        return wills[receiver].immediate;
    }

    function isPackageClaimed(address receiver) external view returns (bool) {
        return wills[receiver].packageClaimed;
    }

    function getGracePeriod() external view returns (euint64) {
        return gracePeriod;
    }

    function getLastCheckIn() external view returns (euint64) {
        return lastCheckIn;
    }

    /// @dev ERC721 detection via ERC165 (0x80ac58cd)
    function _isERC721(address token) internal view returns (bool) {
        (bool ok, bytes memory ret) = token.staticcall(abi.encodeWithSelector(0x01ffc9a7, 0x80ac58cd));
        return ok && ret.length >= 32 && abi.decode(ret, (bool));
    }
}
