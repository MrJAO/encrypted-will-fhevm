import { useState, useCallback } from 'react';
import { Contract, JsonRpcSigner, BrowserProvider } from 'ethers';
import { ENCRYPTED_WILL_ABI, ENCRYPTED_WILL_ADDRESS } from '@/abi/encryptedWill';
import { FhevmInstance } from 'fhevmjs';

interface UseEncryptedWillParams {
  instance: FhevmInstance | undefined;
  ethersSigner: JsonRpcSigner | undefined;
  ethersReadonlyProvider: any;
}

export function useEncryptedWill({
  instance: fhevmInstance,
  ethersSigner,
  ethersReadonlyProvider,
}: UseEncryptedWillParams) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const getContract = useCallback(() => {
    if (!ethersSigner) throw new Error('Signer not available');
    return new Contract(ENCRYPTED_WILL_ADDRESS, ENCRYPTED_WILL_ABI, ethersSigner);
  }, [ethersSigner]);

  const getReadonlyContract = useCallback(() => {
    if (!ethersReadonlyProvider) throw new Error('Provider not available');
    return new Contract(ENCRYPTED_WILL_ADDRESS, ENCRYPTED_WILL_ABI, ethersReadonlyProvider);
  }, [ethersReadonlyProvider]);

  const createWillPackage = useCallback(async (
    receiver: string,
    tokens: string[],
    amounts: number[],
    unlockTimes: number[],
    ipfsHash: string,
    immediate: boolean
  ) => {
    if (!fhevmInstance || !ethersSigner) {
      setMessage('FHEVM or signer not initialized');
      return false;
    }
    
    setLoading(true);
    setMessage('Creating will package...');
    
    try {
      const contract = getContract();
      const userAddress = await ethersSigner.getAddress();
      
      const encryptedAmountsList = await Promise.all(
        amounts.map(async (amt) => {
          const input = fhevmInstance.createEncryptedInput(ENCRYPTED_WILL_ADDRESS, userAddress);
          input.add64(BigInt(amt));
          return await input.encrypt();
        })
      );
      
      const encryptedTimesList = await Promise.all(
        unlockTimes.map(async (time) => {
          const input = fhevmInstance.createEncryptedInput(ENCRYPTED_WILL_ADDRESS, userAddress);
          input.add64(BigInt(time));
          return await input.encrypt();
        })
      );

      const tx = await contract.createWillPackage(
        receiver,
        tokens,
        encryptedAmountsList.map(e => e.handles[0]),
        encryptedAmountsList.map(e => e.inputProof),
        encryptedTimesList.map(e => e.handles[0]),
        encryptedTimesList.map(e => e.inputProof),
        ipfsHash,
        immediate
      );
      
      setMessage('Transaction sent, waiting for confirmation...');
      await tx.wait();
      setMessage('Will package created successfully!');
      return true;
    } catch (error: any) {
      console.error('Create will package error:', error);
      setMessage(`Error: ${error.message || 'Failed to create will'}`);
      return false;
    } finally {
      setLoading(false);
    }
  }, [fhevmInstance, ethersSigner, getContract]);

  const checkIn = useCallback(async (timestamp: number) => {
    if (!fhevmInstance || !ethersSigner) {
      setMessage('FHEVM or signer not initialized');
      return false;
    }
    
    setLoading(true);
    setMessage('Checking in...');
    
    try {
      const contract = getContract();
      const userAddress = await ethersSigner.getAddress();
      const input = fhevmInstance.createEncryptedInput(ENCRYPTED_WILL_ADDRESS, userAddress);
      input.add64(BigInt(timestamp));
      const encrypted = await input.encrypt();
      
      const tx = await contract.checkIn(encrypted.handles[0], encrypted.inputProof);
      setMessage('Transaction sent, waiting for confirmation...');
      await tx.wait();
      setMessage('Check-in successful!');
      return true;
    } catch (error: any) {
      console.error('Check-in error:', error);
      setMessage(`Error: ${error.message || 'Check-in failed'}`);
      return false;
    } finally {
      setLoading(false);
    }
  }, [fhevmInstance, ethersSigner, getContract]);

  const getWillMaker = useCallback(async () => {
    const contract = getReadonlyContract();
    return await contract.willMaker();
  }, [getReadonlyContract]);

  const getWillInfo = useCallback(async (receiver: string) => {
    const contract = getReadonlyContract();
    return await contract.wills(receiver);
  }, [getReadonlyContract]);

  const requestClaimToken = useCallback(async (tokenIndex: number) => {
    if (!fhevmInstance || !ethersSigner) {
      setMessage('FHEVM or signer not initialized');
      return null;
    }
    
    setLoading(true);
    setMessage('Requesting claim...');
    
    try {
      const contract = getContract();
      const currentTime = Math.floor(Date.now() / 1000);
      const userAddress = await ethersSigner.getAddress();
      const input = fhevmInstance.createEncryptedInput(ENCRYPTED_WILL_ADDRESS, userAddress);
      input.add64(BigInt(currentTime));
      const encrypted = await input.encrypt();
      
      const tx = await contract.requestClaimToken(encrypted.handles[0], encrypted.inputProof, tokenIndex);
      setMessage('Transaction sent, waiting for confirmation...');
      const receipt = await tx.wait();
      setMessage('Claim requested successfully!');
      return receipt;
    } catch (error: any) {
      console.error('Request claim error:', error);
      setMessage(`Error: ${error.message || 'Failed to request claim'}`);
      return null;
    } finally {
      setLoading(false);
    }
  }, [fhevmInstance, ethersSigner, getContract]);

  const claimWillPackage = useCallback(async () => {
    if (!fhevmInstance || !ethersSigner) {
      setMessage('FHEVM or signer not initialized');
      return false;
    }
    
    setLoading(true);
    setMessage('Claiming package...');
    
    try {
      const contract = getContract();
      const currentTime = Math.floor(Date.now() / 1000);
      const userAddress = await ethersSigner.getAddress();
      const input = fhevmInstance.createEncryptedInput(ENCRYPTED_WILL_ADDRESS, userAddress);
      input.add64(BigInt(currentTime));
      const encrypted = await input.encrypt();
      
      const tx = await contract.claimWillPackage(encrypted.handles[0], encrypted.inputProof);
      setMessage('Transaction sent, waiting for confirmation...');
      await tx.wait();
      setMessage('Package claimed successfully!');
      return true;
    } catch (error: any) {
      console.error('Claim package error:', error);
      setMessage(`Error: ${error.message || 'Failed to claim package'}`);
      return false;
    } finally {
      setLoading(false);
    }
  }, [fhevmInstance, ethersSigner, getContract]);

  return {
    loading,
    message,
    createWillPackage,
    checkIn,
    getWillMaker,
    getWillInfo,
    requestClaimToken,
    claimWillPackage,
  };
}