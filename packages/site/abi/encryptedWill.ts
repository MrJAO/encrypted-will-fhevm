export const ENCRYPTED_WILL_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [],
    "name": "Cancelled",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "address", "name": "willMaker", "type": "address" }
    ],
    "name": "CheckIn",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "uint256", "name": "requestId", "type": "uint256" },
      { "indexed": true, "internalType": "address", "name": "receiver", "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "tokenIndex", "type": "uint256" }
    ],
    "name": "ClaimRequested",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [],
    "name": "Paused",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [],
    "name": "Unpaused",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "address", "name": "receiver", "type": "address" },
      { "indexed": true, "internalType": "address", "name": "token", "type": "address" },
      { "indexed": false, "internalType": "uint256", "name": "amountOrId", "type": "uint256" }
    ],
    "name": "WillClaimed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "address", "name": "receiver", "type": "address" },
      { "indexed": true, "internalType": "address", "name": "token", "type": "address" },
      { "indexed": false, "internalType": "string", "name": "ipfsHash", "type": "string" }
    ],
    "name": "WillCreated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "address", "name": "receiver", "type": "address" },
      { "indexed": false, "internalType": "string", "name": "ipfsHash", "type": "string" }
    ],
    "name": "WillPackageClaimed",
    "type": "event"
  },
  {
    "inputs": [
      { "internalType": "uint256", "name": "requestId", "type": "uint256" },
      { "internalType": "bool", "name": "decryptedClaimable", "type": "bool" },
      { "internalType": "uint64", "name": "decryptedAmount", "type": "uint64" },
      // { "internalType": "bytes[]", "name": "signatures", "type": "bytes[]" }
      { "internalType": "bytes[]", "name": "", "type": "bytes[]" }
    ],
    "name": "callbackClaimToken",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "address[]", "name": "tokens", "type": "address[]" },
      { "internalType": "address[]", "name": "nftTokens", "type": "address[]" }
    ],
    "name": "cancelContract",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "bytes32", "name": "encryptedTimestamp", "type": "bytes32" },
      { "internalType": "bytes", "name": "timestampProof", "type": "bytes" }
    ],
    "name": "checkIn",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "bytes32", "name": "currentTime", "type": "bytes32" },
      { "internalType": "bytes", "name": "currentTimeProof", "type": "bytes" }
    ],
    "name": "claimWillPackage",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      { "internalType": "address", "name": "receiver", "type": "address" },
      { "internalType": "address[]", "name": "tokens", "type": "address[]" },
      { "internalType": "bytes32[]", "name": "amounts", "type": "bytes32[]" },
      { "internalType": "bytes[]", "name": "amountProofs", "type": "bytes[]" },
      { "internalType": "bytes32[]", "name": "unlockTimes", "type": "bytes32[]" },
      { "internalType": "bytes[]", "name": "unlockTimeProofs", "type": "bytes[]" },
      { "internalType": "string", "name": "ipfsHash", "type": "string" },
      { "internalType": "bool", "name": "immediate", "type": "bool" }
    ],
    "name": "createWillPackage",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [], "name": "getGracePeriod", "outputs": [{ "internalType": "bytes32", "name": "", "type": "bytes32" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "receiver", "type": "address" }],
    "name": "getIpfsHash", "outputs": [{ "internalType": "string", "name": "", "type": "string" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [], "name": "getLastCheckIn", "outputs": [{ "internalType": "bytes32", "name": "", "type": "bytes32" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "receiver", "type": "address" }],
    "name": "isImmediate", "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "receiver", "type": "address" }],
    "name": "isPackageClaimed", "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [
      { "internalType": "bytes32", "name": "currentTime", "type": "bytes32" },
      { "internalType": "bytes", "name": "currentTimeProof", "type": "bytes" },
      { "internalType": "address", "name": "receiver", "type": "address" },
      { "internalType": "uint256", "name": "tokenIndex", "type": "uint256" }
    ],
    "name": "isTokenClaimable", "outputs": [{ "internalType": "bytes32", "name": "", "type": "bytes32" }], "stateMutability": "nonpayable", "type": "function"
  },
  {
    "inputs": [], "name": "lastCheckIn", "outputs": [{ "internalType": "bytes32", "name": "", "type": "bytes32" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [], "name": "nextRequestId", "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [], "name": "pause", "outputs": [], "stateMutability": "nonpayable", "type": "function"
  },
  {
    "inputs": [], "name": "paused", "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [], "name": "protocolId", "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "pure", "type": "function"
  },
  {
    "inputs": [
      { "internalType": "bytes32", "name": "currentTime", "type": "bytes32" },
      { "internalType": "bytes", "name": "currentTimeProof", "type": "bytes" },
      { "internalType": "uint256", "name": "tokenIndex", "type": "uint256" }
    ],
    "name": "requestClaimToken", "outputs": [{ "internalType": "uint256", "name": "requestId", "type": "uint256" }], "stateMutability": "nonpayable", "type": "function"
  },
  {
    "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "name": "requestReceiver", "outputs": [{ "internalType": "address", "name": "", "type": "address" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "name": "requestTokenIndex", "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [], "name": "unpause", "outputs": [], "stateMutability": "nonpayable", "type": "function"
  },
  {
    "inputs": [], "name": "willMaker", "outputs": [{ "internalType": "address", "name": "", "type": "address" }], "stateMutability": "view", "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "", "type": "address" }],
    "name": "wills",
    "outputs": [
      { "internalType": "string", "name": "ipfsHash", "type": "string" },
      { "internalType": "bool", "name": "packageClaimed", "type": "bool" },
      { "internalType": "bool", "name": "immediate", "type": "bool" }
    ],
    "stateMutability": "view",
    "type": "function"
  }
] as const;

export const ENCRYPTED_WILL_ADDRESS = "0x1f036DB021e447b083D8F3c9F875464d17fFd18F";
