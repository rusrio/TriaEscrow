import { useState } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther } from 'viem';
import { ESCROW_CONTRACTS, ESCROW_ABI } from '@/config/contracts';
import { createOrderAction } from '@/components/marketplace/actions';

export function useCreateOrder() {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const createOrder = async (offer: any, tradeAmount: string) => {
    if (!address) {
      setError('Wallet not connected');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const contractAddress = ESCROW_CONTRACTS[offer.chainId];
      if (!contractAddress) {
        throw new Error(`No escrow contract for chainId ${offer.chainId}`);
      }

      let txHash: string;

      if (offer.assetType === 'NATIVE') {
        const amountInWei = parseEther(tradeAmount);
        
        const hash = await writeContractAsync({
          address: contractAddress as `0x${string}`,
          abi: ESCROW_ABI,
          functionName: 'createNativeEscrow',
          args: [offer.merchant.address, amountInWei],
          value: amountInWei,
        });

        txHash = hash;

      } else if (offer.assetType === 'ERC20') {
        const amountInWei = parseEther(tradeAmount);
        
        const hash = await writeContractAsync({
          address: contractAddress as `0x${string}`,
          abi: ESCROW_ABI,
          functionName: 'createERC20Escrow',
          args: [offer.merchant.address, amountInWei, offer.currency],
        });

        txHash = hash;

      } else if (offer.assetType === 'ERC721') {
        const nftData = {
          contractAddress: offer.nftContract,
          tokenId: offer.nftTokenId,
        };
        
        const hash = await writeContractAsync({
          address: contractAddress as `0x${string}`,
          abi: ESCROW_ABI,
          functionName: 'createERC721Escrow',
          args: [offer.merchant.address, nftData],
        });

        txHash = hash;

      } else {
        throw new Error('Unsupported asset type');
      }

      const result = await createOrderAction({
        offerId: offer.id,
        userAddress: address,
        merchantAddress: offer.merchant.address,
        chainId: offer.chainId,
        contractAddr: contractAddress,
        txHash,
        assetType: offer.assetType,
        amount: tradeAmount,
        currency: offer.currency,
        nftContract: offer.nftContract,
        nftTokenId: offer.nftTokenId,
      });

      if (!result.ok) {
        throw new Error(result.error || 'Failed to create order');
      }

      setLoading(false);
      return result.order;

    } catch (err: any) {
      console.error('Error creating order:', err);
      setError(err.message || 'Transaction failed');
      setLoading(false);
      throw err;
    }
  };

  return { createOrder, loading, error };
}
