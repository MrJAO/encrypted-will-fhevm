'use client';

import { useState, useEffect } from 'react';
// @ts-ignore
import { useFhevm } from '@fhevm/react';
import { useEncryptedWill } from '@/hooks/useEncryptedWill';
import { useMetaMaskEthersSigner } from '@/hooks/metamask/useMetaMaskEthersSigner';
import { fetchWillMetadata } from '@/lib/filebase';

export function WillReceiverDashboard() {
  const {
    provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    initialMockChains,
  } = useMetaMaskEthersSigner();

  const {
    instance: fhevmInstance,
    status: fhevmStatus,
  } = useFhevm({
    provider,
    chainId,
    initialMockChains,
    enabled: true,
  });

  const { loading, message, getWillInfo, claimWillPackage } = useEncryptedWill({
    instance: fhevmInstance,
    ethersSigner,
    ethersReadonlyProvider,
  });
  
  const [address, setAddress] = useState('');
  const [willInfo, setWillInfo] = useState<any>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingMetadata, setLoadingMetadata] = useState(false);

  useEffect(() => {
    if (ethersSigner) {
      ethersSigner.getAddress().then(async (addr) => {
        setAddress(addr);
        try {
          const info = await getWillInfo(addr);
          setWillInfo(info);
          setLoadError(null);

          // Fetch metadata from IPFS
          if (info.ipfsHash) {
            setLoadingMetadata(true);
            const meta = await fetchWillMetadata(info.ipfsHash);
            setMetadata(meta);
            setLoadingMetadata(false);
          }
        } catch (error: any) {
          console.error('Failed to load will info:', error);
          if (error.code === 'BAD_DATA') {
            setLoadError('No will has been created for your address yet');
          } else {
            setLoadError('Failed to load will information');
          }
        }
      });
    }
  }, [ethersSigner, getWillInfo]);

  const handleClaimPackage = async () => {
    const success = await claimWillPackage();
    if (success && address) {
      try {
        const info = await getWillInfo(address);
        setWillInfo(info);
        setLoadError(null);
      } catch (error) {
        console.error('Failed to reload will info:', error);
      }
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6">
      <div className="glass-effect rounded-2xl p-8 text-white">
        <h1 className="text-4xl font-bold mb-8">Will Receiver Dashboard</h1>
        <p className="text-gray-300 mb-2">Address: {address}</p>
        <p className="text-gray-400 text-sm mb-6">FHEVM Status: {fhevmStatus}</p>

        {message && (
          <div className="mb-6 p-4 bg-blue-500/20 rounded-lg border border-blue-500/30">
            <p className="text-blue-200">{message}</p>
          </div>
        )}

        <div className="mb-8 p-6 bg-black/30 rounded-xl">
          <h2 className="text-2xl font-semibold mb-4">Your Will Information</h2>
          
          {loadError ? (
            <div className="p-4 bg-yellow-500/20 rounded-lg border border-yellow-500/30">
              <p className="text-yellow-200">{loadError}</p>
              <p className="text-sm text-yellow-300 mt-2">
                Ask the will maker to create a will package for your address
              </p>
            </div>
          ) : willInfo ? (
            <div className="space-y-4">
              <div className="p-4 bg-white/5 rounded-lg">
                <p className="text-sm text-gray-400">Status</p>
                <p className="text-lg font-semibold">
                  {willInfo.packageClaimed ? '✅ Claimed' : '⏳ Pending'}
                </p>
              </div>

              <div className="p-4 bg-white/5 rounded-lg">
                <p className="text-sm text-gray-400">Transfer Type</p>
                <p className="text-lg font-semibold">
                  {willInfo.immediate ? '⚡ Immediate' : '🔒 Time-locked'}
                </p>
              </div>

              {loadingMetadata && (
                <div className="p-4 bg-white/5 rounded-lg">
                  <p className="text-gray-400">Loading message and image...</p>
                </div>
              )}

              {metadata && (
                <>
                  {metadata.message && (
                    <div className="p-4 bg-white/5 rounded-lg">
                      <p className="text-sm text-gray-400 mb-2">Personal Message</p>
                      <div className="p-4 bg-black/30 rounded-lg border-l-4 border-blue-500">
                        <p className="text-white whitespace-pre-wrap">{metadata.message}</p>
                      </div>
                    </div>
                  )}

                  {metadata.image && metadata.image !== 'ipfs://' && (
                    <div className="p-4 bg-white/5 rounded-lg">
                      <p className="text-sm text-gray-400 mb-2">Attached Image</p>
                      <img
                        src={metadata.image.replace('ipfs://', 'https://ipfs.filebase.io/ipfs/')}
                        alt="Will attachment"
                        className="max-w-full rounded-lg"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  {metadata.timestamp && (
                    <div className="p-4 bg-white/5 rounded-lg">
                      <p className="text-sm text-gray-400">Created</p>
                      <p className="text-sm">
                        {new Date(metadata.timestamp).toLocaleString()}
                      </p>
                    </div>
                  )}
                </>
              )}

              {willInfo.ipfsHash && !metadata && !loadingMetadata && (
                <div className="p-4 bg-white/5 rounded-lg">
                  <p className="text-sm text-gray-400">IPFS Hash</p>
                  <p className="text-xs font-mono break-all">{willInfo.ipfsHash}</p>
                </div>
              )}
            </div>
          ) : (
            <p>Loading...</p>
          )}
        </div>

        <div className="p-6 bg-black/30 rounded-xl">
          <h2 className="text-2xl font-semibold mb-4">Claim Will Package</h2>
          <p className="text-sm text-gray-400 mb-4">
            {willInfo?.immediate 
              ? 'This will is immediately claimable.' 
              : 'This will can only be claimed after the unlock time or grace period.'}
          </p>
          <button
            onClick={handleClaimPackage}
            disabled={loading || willInfo?.packageClaimed || !fhevmInstance || !!loadError}
            className="btn-primary text-black font-bold py-3 px-8 rounded-lg w-full disabled:opacity-50"
          >
            {loading ? 'Processing...' : willInfo?.packageClaimed ? 'Already Decrypted' : 'Decrypt Will'}
          </button>
        </div>
      </div>
    </div>
  );
}