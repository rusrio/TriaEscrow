"use client";

import { useState, useEffect } from "react";
import { useAccount, useSwitchChain, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useRouter } from "next/navigation";
import { parseEther } from "viem";
import { getMerchantPendingOrdersAction, updateOrderWithTxAction } from "./actions";
import { ESCROW_CONTRACTS, CHAIN_NAMES, ESCROW_ABI } from "@/config/contracts";
import toast from 'react-hot-toast';

export default function MerchantPendingOrders() {
  const router = useRouter();
  const { address, chainId: currentChainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [error, setError] = useState("");

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash as `0x${string}` | undefined,
  });

  useEffect(() => {
    if (address) {
      loadOrders();
    }
  }, [address]);

  useEffect(() => {
    if (isConfirmed && txHash && processingOrderId) {
      handleTransactionConfirmed();
    }
  }, [isConfirmed, txHash, processingOrderId]);

  const loadOrders = async () => {
    if (!address) return;
    
    setLoading(true);
    const result = await getMerchantPendingOrdersAction(address);
    if (result.ok) {
      setOrders(result.orders || []);
    }
    setLoading(false);
  };

  const handleTransactionConfirmed = async () => {
    if (!processingOrderId || !txHash) return;

    const order = orders.find(o => o.id === processingOrderId);
    if (!order) return;

    const contractAddress = ESCROW_CONTRACTS[order.chainId];

    const result = await updateOrderWithTxAction({
      orderId: processingOrderId,
      txHash,
      contractAddr: contractAddress,
      status: 'CREATED',
    });

    if (result.ok) {
      await loadOrders();
      setTxHash(null);
      setProcessingOrderId(null);
      setError("");
    } else {
      setError(result.error || "Failed to update order");
    }
  };

  const handleFundEscrow = async (order: any) => {
    if (!address) return;

    setProcessingOrderId(order.id);
    setError("");
    setTxHash(null);

    try {
      if (currentChainId !== order.chainId) {
        await switchChainAsync({ chainId: order.chainId });
      }

      const contractAddress = ESCROW_CONTRACTS[order.chainId];
      if (!contractAddress) {
        throw new Error(`No escrow contract for chainId ${order.chainId}`);
      }

      let hash: string;

      if (order.assetType === 'NATIVE') {
        const amountInWei = parseEther(order.amount);
        
        hash = await writeContractAsync({
          address: contractAddress as `0x${string}`,
          abi: ESCROW_ABI,
          functionName: 'createNativeEscrow',
          args: [order.recipient as `0x${string}`, amountInWei],
          value: amountInWei,
        });

      } else if (order.assetType === 'ERC20') {
        const amountInWei = parseEther(order.amount);
        
        hash = await writeContractAsync({
          address: contractAddress as `0x${string}`,
          abi: ESCROW_ABI,
          functionName: 'createERC20Escrow',
          args: [
            order.recipient as `0x${string}`, 
            amountInWei, 
            order.currency as `0x${string}`
          ],
        });

      } else if (order.assetType === 'ERC721') {
        const nftData = {
          contractAddress: order.nftContract as `0x${string}`,
          tokenId: BigInt(order.nftTokenId),
        };
        
        hash = await writeContractAsync({
          address: contractAddress as `0x${string}`,
          abi: ESCROW_ABI,
          functionName: 'createERC721Escrow',
          args: [order.recipient as `0x${string}`, nftData],
        });

      } else {
        throw new Error('Unsupported asset type');
      }

      setTxHash(hash);

    } catch (err: any) {
      console.error('Error funding escrow:', err);
      setError(err.message || 'Transaction failed');
      setProcessingOrderId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-gray-400">No pending orders</p>
        <p className="text-sm text-gray-500 mt-2">Orders will appear here when buyers accept your offers</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-6">
        <div className="flex gap-3">
          <svg className="w-5 h-5 text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-blue-400">
            These buyers have requested to purchase from your sell offers. Fund the escrow to proceed.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl mb-4">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {orders.map((order) => {
        const isProcessing = processingOrderId === order.id;
        const needsNetworkSwitch = currentChainId !== order.chainId;
        
        return (
          <div key={order.id} className="bg-[#0a1117] border border-white/10 rounded-2xl p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-3 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-semibold rounded-lg">
                    PENDING ACTION
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(order.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-gray-400">
                  Buyer: <span className="text-white font-mono">{order.recipient.slice(0, 6)}...{order.recipient.slice(-4)}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-gray-400 mb-1">Amount</p>
                <p className="text-white font-medium">{order.amount} {order.assetType}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Network</p>
                <p className="text-white font-medium">{CHAIN_NAMES[order.chainId]}</p>
              </div>
              {order.offer?.method && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-400 mb-1">Payment Method</p>
                  <p className="text-white font-medium">{order.offer.method}</p>
                </div>
              )}
            </div>

            {needsNetworkSwitch && !isProcessing && (
              <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <p className="text-xs text-yellow-400">
                  You'll need to switch to {CHAIN_NAMES[order.chainId]} network
                </p>
              </div>
            )}

            {isProcessing && (
              <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <div className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <p className="text-xs text-blue-400">
                    {isConfirming 
                      ? "Waiting for confirmation..." 
                      : "Transaction sent, waiting for blockchain confirmation..."}
                  </p>
                </div>
                {txHash && (
                  <p className="text-xs text-gray-400 mt-2 font-mono break-all">
                    Tx: {txHash}
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => router.push(`/orders/${order.id}`)}
                className="flex-1 bg-white/5 text-white py-3 rounded-full font-semibold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Chat
              </button>

              <button
                onClick={() => handleFundEscrow(order)}
                disabled={isProcessing}
                className="flex-1 bg-purple-500 text-white py-3 rounded-full font-semibold hover:bg-purple-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    {isConfirming ? "Confirming..." : "Processing..."}
                  </span>
                ) : (
                  "Fund Escrow"
                )}
              </button>
            </div>

            {(order.assetType === 'ERC20' || order.assetType === 'ERC721') && !isProcessing && (
              <p className="text-xs text-gray-500 text-center mt-2">
                ⚠️ Make sure you've approved the {order.assetType === 'ERC20' ? 'token' : 'NFT'} for the escrow contract first
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
