"use client";

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useRouter } from "next/navigation";
import { getMerchantActiveOrdersAction, releaseEscrowAction } from "./actions";
import { CHAIN_NAMES, ESCROW_ABI } from "@/config/contracts";
import AppealModal from "./AppealModal";

export default function MerchantActiveOrders() {
  const router = useRouter();
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  const [appealingOrderId, setAppealingOrderId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [txHash, setTxHash] = useState<string | null>(null);

  const { 
    isLoading: isConfirming, 
    isSuccess: isConfirmed,
    isError: txError,
    error: txErrorDetails 
  } = useWaitForTransactionReceipt({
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

  useEffect(() => {
    if (txError && processingOrderId) {
      handleTransactionError();
    }
  }, [txError, processingOrderId]);

  const loadOrders = async () => {
    if (!address) return;
    
    setLoading(true);
    const result = await getMerchantActiveOrdersAction(address);
    if (result.ok) {
      setOrders(result.orders || []);
    }
    setLoading(false);
  };

  const handleTransactionConfirmed = async () => {
    if (!processingOrderId || !txHash) return;

    console.log('✅ Transaction confirmed on-chain:', txHash);

    const result = await releaseEscrowAction(processingOrderId);
    
    if (result.ok) {
      console.log('✅ Database updated successfully');
      await loadOrders();
      setTxHash(null);
      setProcessingOrderId(null);
      setError("");
    } else {
      setError(result.error || "Failed to update order in database");
    }
  };

  const handleTransactionError = () => {
    console.error('❌ Transaction failed on-chain:', txErrorDetails);
    setError(`Transaction failed: ${txErrorDetails?.message || 'Unknown error'}`);
    setTxHash(null);
    setProcessingOrderId(null);
  };

  const handleReleaseEscrow = async (order: any) => {
    if (!address || order.status !== 'FIAT_PAID') return;

    setProcessingOrderId(order.id);
    setError("");
    setTxHash(null);

    try {
      const hash = await writeContractAsync({
        address: order.contractAddr as `0x${string}`,
        abi: ESCROW_ABI,
        functionName: 'releaseEscrow',
        args: [order.orderIdOnChain || 1],
      });

      console.log('📝 Release transaction sent:', hash);
      setTxHash(hash);

    } catch (err: any) {
      console.error('❌ Error sending transaction:', err);
      
      let errorMessage = 'Transaction failed';
      
      if (err.message?.includes('user rejected')) {
        errorMessage = 'Transaction rejected by user';
      } else if (err.message?.includes('insufficient funds')) {
        errorMessage = 'Insufficient funds for gas';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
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
        <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <p className="text-gray-400">No active orders</p>
        <p className="text-sm text-gray-500 mt-2">Your sales will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl mb-4">
          <div className="flex gap-3">
            <svg className="w-5 h-5 text-red-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-red-400 mb-1">Transaction Failed</p>
              <p className="text-sm text-red-400">{error}</p>
            </div>
          </div>
        </div>
      )}

      {orders.map((order) => {
        const buyer = order.user;
        const buyerAddress = order.recipient;
        const shortAddress = buyerAddress 
          ? `${buyerAddress.slice(0, 6)}...${buyerAddress.slice(-4)}`
          : 'Unknown';
        const isProcessing = processingOrderId === order.id;

        return (
          <div key={order.id} className="bg-[#0a1117] border border-white/10 rounded-2xl p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-3 py-1 text-xs font-semibold rounded-lg ${
                    order.status === 'CREATED' 
                      ? 'bg-blue-500/20 text-blue-400'
                      : order.status === 'FIAT_PAID'
                      ? 'bg-green-500/20 text-green-400'
                      : order.status === 'APPEAL'
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {order.status === 'CREATED' 
                      ? 'WAITING FOR PAYMENT'
                      : order.status === 'FIAT_PAID'
                      ? 'READY TO RELEASE'
                      : order.status === 'APPEAL'
                      ? 'UNDER APPEAL'
                      : order.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(order.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-gray-400">
                  Buyer: <span className="text-white font-mono">
                    {buyer?.displayName || shortAddress}
                  </span>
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
              {order.txHash && (
                <div className="col-span-2">
                  <p className="text-xs text-gray-400 mb-1">Transaction</p>
                  <a 
                    href={`https://etherscan.io/tx/${order.txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-purple-400 hover:text-purple-300 font-mono break-all"
                  >
                    {order.txHash.slice(0, 10)}...{order.txHash.slice(-8)}
                  </a>
                </div>
              )}
            </div>

            {order.status === 'CREATED' && (
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-4">
                <div className="flex gap-3">
                  <svg className="w-5 h-5 text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm text-blue-400 font-medium mb-1">
                      Waiting for buyer payment
                    </p>
                    <p className="text-xs text-blue-400/80">
                      The buyer needs to send fiat payment and mark as paid.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {order.status === 'FIAT_PAID' && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 mb-4">
                <div className="flex gap-3">
                  <svg className="w-5 h-5 text-green-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm text-green-400 font-medium mb-1">
                      Buyer marked as paid
                    </p>
                    <p className="text-xs text-green-400/80">
                      Verify you received the payment, then release the escrow.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {order.status === 'APPEAL' && (
              <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 mb-4">
                <div className="flex gap-3">
                  <svg className="w-5 h-5 text-orange-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <div>
                    <p className="text-sm text-orange-400 font-medium mb-1">
                      Appeal in progress
                    </p>
                    <p className="text-xs text-orange-400/80">
                      An admin is reviewing this case. Funds are frozen until resolution.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {isProcessing && (
              <div className={`mb-4 p-3 rounded-lg ${
                txError 
                  ? 'bg-red-500/10 border border-red-500/20'
                  : isConfirmed
                  ? 'bg-green-500/10 border border-green-500/20'
                  : 'bg-blue-500/10 border border-blue-500/20'
              }`}>
                <div className="flex items-center gap-2">
                  {txError ? (
                    <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : isConfirmed ? (
                    <svg className="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className={`animate-spin h-4 w-4 ${isConfirming ? 'text-blue-400' : 'text-yellow-400'}`} fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  )}
                  <p className={`text-xs ${
                    txError 
                      ? 'text-red-400'
                      : isConfirmed
                      ? 'text-green-400'
                      : 'text-blue-400'
                  }`}>
                    {txError 
                      ? "Transaction failed on blockchain" 
                      : isConfirmed
                      ? "Transaction confirmed! Updating..."
                      : isConfirming 
                      ? "Waiting for blockchain confirmation..." 
                      : "Transaction sent to blockchain..."}
                  </p>
                </div>
                {txHash && !txError && (
                  <p className="text-xs text-gray-400 mt-2 font-mono break-all">
                    Tx: {txHash}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-3">
              <div className="flex gap-3">
                <button
                  onClick={() => router.push(`/orders/${order.id}`)}
                  className="flex-1 bg-white/5 text-white py-3 rounded-full font-semibold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  Chat with Buyer
                </button>

                {order.status === 'CREATED' && (
                  <button
                    disabled
                    className="flex-1 bg-white/5 text-gray-400 py-3 rounded-full font-semibold cursor-not-allowed"
                  >
                    Waiting for Payment...
                  </button>
                )}

                {order.status === 'FIAT_PAID' && (
                  <button
                    onClick={() => handleReleaseEscrow(order)}
                    disabled={isProcessing}
                    className="flex-1 bg-green-500 text-white py-3 rounded-full font-semibold hover:bg-green-600 transition-all disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        {isConfirming ? "Confirming..." : "Processing..."}
                      </span>
                    ) : (
                      "Release Escrow"
                    )}
                  </button>
                )}

                {order.status === 'APPEAL' && (
                  <button
                    disabled
                    className="flex-1 bg-orange-500/20 text-orange-400 py-3 rounded-full font-semibold cursor-not-allowed"
                  >
                    Under Review by Admin
                  </button>
                )}
              </div>

              {(order.status === 'CREATED' || order.status === 'FIAT_PAID') && (
                <button
                  onClick={() => setAppealingOrderId(order.id)}
                  className="w-full px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full font-semibold hover:bg-red-500/20 transition-all flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  Open Appeal
                </button>
              )}
            </div>

            {order.offer?.description && (
              <p className="text-xs text-gray-500 mt-4 pt-4 border-t border-white/10">
                {order.offer.description}
              </p>
            )}

            {appealingOrderId === order.id && (
              <AppealModal
                order={order}
                onClose={() => setAppealingOrderId(null)}
                onSuccess={() => {
                  setAppealingOrderId(null);
                  loadOrders();
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
