'use client';

import { useState } from 'react';
import { useMetaMaskEthersSigner } from '@/hooks/metamask/useMetaMaskEthersSigner';
import { WillMakerDashboard } from '@/components/WillMakerDashboard';
import { WillReceiverDashboard } from '@/components/WillReceiverDashboard';

declare global {
  interface Window {
    ethereum?: any;
  }
}

const LOCAL_CHAIN_ID = 31337;

export default function Home() {
  const { accounts, isConnected, connect, chainId } = useMetaMaskEthersSigner();
  const [selectedRole, setSelectedRole] = useState<'maker' | 'receiver' | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const handleDisconnect = async () => {
    setSelectedRole(null);
    window.location.reload();
  };

  const handleRoleSelect = (role: 'maker' | 'receiver') => {
    setSelectedRole(role);
    if (!isConnected) {
      connect();
    }
  };

  // Check network after connection
  if (isConnected && chainId !== LOCAL_CHAIN_ID) {
    if (!networkError) {
      setNetworkError(`Wrong network. Please switch to Localhost (Chain ID: ${LOCAL_CHAIN_ID})`);
    }
  } else if (networkError && chainId === LOCAL_CHAIN_ID) {
    setNetworkError(null);
  }

  // Role selection screen
  if (!selectedRole) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="glass-effect rounded-2xl p-12 text-white text-center max-w-md">
          <h1 className="text-4xl font-bold mb-6">Encrypted Will FHEVM</h1>
          <p className="text-lg mb-8 text-gray-300">Local FHEVM Network</p>
          
          <div className="space-y-4">
            <button
              onClick={() => handleRoleSelect('maker')}
              className="btn-primary text-black font-bold py-4 px-8 rounded-lg text-xl w-full"
            >
              Enter as Will Maker
            </button>
            
            <button
              onClick={() => handleRoleSelect('receiver')}
              className="btn-primary text-black font-bold py-4 px-8 rounded-lg text-xl w-full"
            >
              Enter as Will Receiver
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Network error screen
  if (networkError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="glass-effect rounded-2xl p-12 text-white text-center max-w-2xl">
          <h1 className="text-4xl font-bold mb-6 text-red-400">Network Error</h1>
          <p className="text-xl mb-4">{networkError}</p>
          <p className="text-sm text-gray-400">Current Chain ID: {chainId}</p>
          <p className="text-sm text-gray-400 mt-2">Expected: {LOCAL_CHAIN_ID} (Localhost)</p>
          <button
            onClick={handleDisconnect}
            className="mt-6 px-6 py-2 bg-red-500 hover:bg-red-600 rounded-lg"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // Waiting for connection
  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="glass-effect rounded-2xl p-12 text-white text-center">
          <p className="text-xl mb-4">Connecting wallet...</p>
          <button
            onClick={handleDisconnect}
            className="px-6 py-2 bg-gray-500 hover:bg-gray-600 rounded-lg"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // Main dashboard with logout
  return (
    <main className="min-h-screen py-12">
      <div className="fixed top-4 right-4 z-50">
        <button
          onClick={handleDisconnect}
          className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white font-semibold"
        >
          Logout
        </button>
      </div>
      
      {selectedRole === 'maker' ? <WillMakerDashboard /> : <WillReceiverDashboard />}
    </main>
  );
}