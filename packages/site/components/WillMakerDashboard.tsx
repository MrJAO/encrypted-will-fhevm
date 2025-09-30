'use client';

import { useState, useEffect } from 'react';
// @ts-ignore
import { useFhevm } from '@fhevm/react';
import { useEncryptedWill } from '@/hooks/useEncryptedWill';
import { useMetaMaskEthersSigner } from '@/hooks/metamask/useMetaMaskEthersSigner';
import { createWillPackage as uploadWillPackage } from '@/lib/filebase';

export function WillMakerDashboard() {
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

  const { loading, message, createWillPackage, checkIn } = useEncryptedWill({
    instance: fhevmInstance,
    ethersSigner,
    ethersReadonlyProvider,
  });
  
  const [address, setAddress] = useState('');
  const [receiver, setReceiver] = useState('');
  const [personalMessage, setPersonalMessage] = useState('');
  const [ethAmount, setEthAmount] = useState('');
  const [unlockDate, setUnlockDate] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [immediate, setImmediate] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (ethersSigner) {
      ethersSigner.getAddress().then(setAddress);
    }
  }, [ethersSigner]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateWill = async () => {
    if (!receiver || !personalMessage || !ethAmount) {
      alert('Please fill in receiver address, message, and ETH amount');
      return;
    }

    if (!immediate && !unlockDate) {
      alert('Please select an unlock date or enable immediate transfer');
      return;
    }

    try {
      setUploading(true);
      
      // Upload to Filebase
      const ipfsHash = await uploadWillPackage(
        personalMessage,
        selectedFile,
        address,
        receiver
      );
      
      // Convert ETH amount to wei (multiply by 10^18)
      const weiAmount = Math.floor(parseFloat(ethAmount) * 1e18);
      
      // Convert date to Unix timestamp
      const unlockTimestamp = immediate 
        ? Math.floor(Date.now() / 1000) 
        : Math.floor(new Date(unlockDate).getTime() / 1000);

      // Use zero address for native ETH
      const ETH_ADDRESS = '0x0000000000000000000000000000000000000000';
      
      setUploading(false);
      
      const success = await createWillPackage(
        receiver,
        [ETH_ADDRESS],
        [weiAmount],
        [unlockTimestamp],
        ipfsHash,
        immediate
      );
      
      if (success) {
        setReceiver('');
        setPersonalMessage('');
        setEthAmount('');
        setUnlockDate('');
        setSelectedFile(null);
        setImagePreview(null);
        setImmediate(false);
      }
    } catch (error: any) {
      setUploading(false);
      alert(`Error: ${error.message}`);
    }
  };

  const handleCheckIn = async () => {
    const timestamp = Math.floor(Date.now() / 1000);
    await checkIn(timestamp);
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6">
      <div className="glass-effect rounded-2xl p-8 text-white">
        <h1 className="text-4xl font-bold mb-8">Will Maker Dashboard</h1>
        <p className="text-gray-300 mb-2">Address: {address}</p>
        <p className="text-gray-400 text-sm mb-6">FHEVM Status: {fhevmStatus}</p>

        {message && (
          <div className="mb-6 p-4 bg-blue-500/20 rounded-lg border border-blue-500/30">
            <p className="text-blue-200">{message}</p>
          </div>
        )}

        <div className="mb-8 p-6 bg-black/30 rounded-xl">
          <h2 className="text-2xl font-semibold mb-4">Check-In</h2>
          <p className="text-sm text-gray-400 mb-4">
            Regular check-ins prove you're alive. Your beneficiaries can only claim after the grace period without check-ins.
          </p>
          <button
            onClick={handleCheckIn}
            disabled={loading || !fhevmInstance}
            className="btn-primary text-black font-bold py-3 px-8 rounded-lg disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Check-In Now'}
          </button>
        </div>

        <div className="p-6 bg-black/30 rounded-xl">
          <h2 className="text-2xl font-semibold mb-6">Create Will Package</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Receiver Address *</label>
              <input
                type="text"
                placeholder="0x..."
                value={receiver}
                onChange={(e) => setReceiver(e.target.value)}
                className="w-full p-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Personal Message *</label>
              <textarea
                placeholder="Write a message to your loved one..."
                value={personalMessage}
                onChange={(e) => setPersonalMessage(e.target.value)}
                rows={4}
                className="w-full p-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Upload Image (Optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="w-full p-3 rounded-lg bg-white/10 border border-white/20 text-white"
              />
              {imagePreview && (
                <div className="mt-4">
                  <img src={imagePreview} alt="Preview" className="max-w-xs rounded-lg" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">ETH Amount *</label>
              <input
                type="number"
                step="0.001"
                placeholder="0.1"
                value={ethAmount}
                onChange={(e) => setEthAmount(e.target.value)}
                className="w-full p-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-gray-400"
              />
              <p className="text-xs text-gray-400 mt-1">Amount in ETH</p>
            </div>

            <div>
              <label className="flex items-center space-x-3 mb-4">
                <input
                  type="checkbox"
                  checked={immediate}
                  onChange={(e) => setImmediate(e.target.checked)}
                  className="w-5 h-5"
                />
                <span>Immediate Transfer (claimable right away)</span>
              </label>
            </div>

            {!immediate && (
              <div>
                <label className="block text-sm font-medium mb-2">Unlock Date & Time *</label>
                <input
                  type="datetime-local"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  className="w-full p-3 rounded-lg bg-white/10 border border-white/20 text-white"
                />
              </div>
            )}
            
            <button
              onClick={handleCreateWill}
              disabled={loading || uploading || !fhevmInstance}
              className="btn-primary text-black font-bold py-3 px-8 rounded-lg w-full disabled:opacity-50"
            >
              {uploading ? 'Uploading...' : loading ? 'Creating...' : 'Encrypt Will'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}