# Encrypted Will

**Encrypted Will** leverages Fully Homomorphic Encryption (FHE) to bridge traditional estate planning with Web3. It allows you to securely leave a digital Will for your loved ones including private messages, images (or documents), and crypto assets in a confidential way.  

Only the designated **Will Receiver** can access the contents. The data remains hidden from the public while still being verifiable on the blockchain.

---

## UI Preview

![Will Maker Dashboard](./images/will-maker-dashboard.png)

![Will Receiver Dashboard](./images/will-receiver-dashboard.png)

---

## Project Structure

```
packages/fhevm-hardhat-template
├── artifacts/
│   └── contracts/
│       └── EncryptedWill.sol/
│           └── EncryptedWill.dbg.json
│           └── EncryptedWill.json
├── contracts/
│   └── EncryptedWill.sol
├── deploy/
│   └── deploy.ts
├── tasks/
├── test/
├── hardhat.config.ts
└── package.json

packages/site
├── abi/
│   └── EncryptedWill.ts
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx
│   └── providers.tsx
├── components/
│   ├── WillMakerDashboard.tsx
│   └── WillReceiverDashboard.tsx
├── hooks/
│   └── useEncryptedWill.tsx
├── lib/
│   └── filebase.ts
```

---

## Installation

```bash
git clone https://github.com/username/repository-name.git
cd your-root-folder

npm install
npm install fhevmjs ethers@6
npm install @fhevm/react
```

---

## Hardhat Setup

```bash
cd packages/fhevm-hardhat-template

npx hardhat vars set INFURA_API_KEY
# Paste your Infura API key

npx hardhat vars set MNEMONIC
# Paste your wallet mnemonic (use a dummy wallet)
```

---

## Deployment

Run locally with:

```bash
cd packages/fhevm-hardhat-template
npx hardhat deploy --network localfhevm
```

Deploy on Sepolia with:

```bash
npx hardhat deploy --network sepolia
```

> **Note:** This version is preconfigured to run on `localfhevm`.

---

---

## Filebase API

**Website:** https://console.filebase.com/

**Buckets:** Create Bucket -> Configure Bucket -> Custom CORS

**Paste:** [
  {
    "ExposeHeaders": [
      "ETag"
    ],
    "AllowedHeaders": [
      "*"
    ],
    "AllowedMethods": [
      "GET",
      "PUT",
      "POST",
      "DELETE"
    ],
    "AllowedOrigins": [
      "http://localhost:3000",
      "https://yourdomain.com"
    ]
  }
]

---

## Frontend Setup

Inside `packages/site/`, create a `.env.local` file:

```
NEXT_PUBLIC_INFURA_API_KEY=your_infura_api_key

# Filebase Configuration
NEXT_PUBLIC_FILEBASE_RPC=https://rpc.filebase.io
NEXT_PUBLIC_FILEBASE_ACCESS_KEY=your_access_key
NEXT_PUBLIC_FILEBASE_SECRET_KEY=your_secret_key
NEXT_PUBLIC_FILEBASE_BUCKET=your_bucket_name
```

---

## Local Wallet Network (MetaMask)

- **Name:** Localhost 8545  
- **RPC URL:** http://localhost:8545/  
- **Chain ID:** 31337  
- **Currency Symbol:** ETH  

---

## Quickstart

1. Start a local Hardhat node (new terminal):  
   ```bash
   npm run hardhat-node
   ```
2. Launch the frontend in mock mode:  
   ```bash
   npm run dev:mock
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your browser (with MetaMask installed).  
4. Connect as either a **Will Maker** or a **Will Receiver**.  

---

## Secondary Files & Notes

- **`<root>/packages/site/hooks/metamask`**: Contains hooks for managing the MetaMask wallet provider. These can be adapted or replaced to support other wallets, following **EIP-6963**.  
- The project is flexible: you can swap out `ethers.js` for React-friendly libraries like **Wagmi** if preferred.  

---

## References

- [Zama FHEVM Hardhat Template](https://github.com/zama-ai/fhevm-hardhat-template)  
- [FHEVM Documentation](https://docs.zama.ai/protocol/solidity-guides/)  
- [Setup Guide: MNEMONIC & INFURA_API_KEY](https://docs.zama.ai/protocol/solidity-guides/getting-started/setup#set-up-the-hardhat-configuration-variables-optional)  

## Future Expansion

- NFT encryption  
- Multiple tokens encryption  
- **Will Maker** additional functions: cancellation, editing, vesting time, deadman switch (check-in)  
- **Will Receiver** additional functions: delegate or transfer Will assets (upon decryption)  
- Stronger security using Zama FHE (considering multi-layer contract architecture, if possible)  