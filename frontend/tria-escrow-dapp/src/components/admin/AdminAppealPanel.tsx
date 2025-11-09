"use client";

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { getAdminAppealsAction, resolveAppealAction } from "./actions";
import { ESCROW_ABI, CHAIN_NAMES, getAdminAddress } from "@/config/contracts";

export default function AdminAppealPanel() {
  const { address, chainId } = useAccount();
  const { writeContractAsync } = useWriteContract();
  
  const [appeals, setAppeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [resolutionType, setResolutionType] = useState<'refund' | 'release' | null>(null);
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

  const currentChainId = chainId || 31337;
  const adminAddress = getAdminAddress(currentChainId);
  const isAdmin = address?.toLowerCase() === adminAddress.toLowerCase();

  useEffect(() => {
    if (isAdmin) {
      loadAppeals();
    } else {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAppeals();
  }, []);

  useEffect(() => {
    if (isConfirmed && txHash && processingId && resolutionType) {
      handleConfirmation();
    }
  }, [isConfirmed, txHash, processingId, resolutionType]);

  useEffect(() => {
    if (txError && txHash) {
      setError(`Transaction failed: ${txErrorDetails?.message || 'Unknown error'}`);
      setTxHash(null);
      setProcessingId(null);
      setResolutionType(null);
    }
  }, [txError, txHash]);

  const loadAppeals = async () => {
    setLoading(true);
    const result = await getAdminAppealsAction();
    if (result.ok) {
      setAppeals(result.appeals || []);
    }
    setLoading(false);
  };

  const handleConfirmation = async () => {
    if (!processingId || !resolutionType) return;

    const result = await resolveAppealAction({
      orderId: processingId,
      resolution: resolutionType === 'refund' ? 'REFUNDED' : 'RELEASED',
      resolvedBy: address!,
    });

    if (result.ok) {
      await loadAppeals();
    } else {
      setError(result.error || 'Failed to update database');
    }

    setTxHash(null);
    setProcessingId(null);
    setResolutionType(null);
  };

  const handleResolve = async (order: any, action: 'refund' | 'release') => {
    setProcessingId(order.id);
    setResolutionType(action);
    setError("");

    try {
      const functionName = action === 'refund' ? 'refundEscrow' : 'releaseEscrow';
      
      const hash = await writeContractAsync({
        address: order.contractAddr as `0x${string}`,
        abi: ESCROW_ABI,
        functionName,
        args: [order.orderIdOnChain || 1],
      });

      console.log(`📝 ${action} transaction sent:`, hash);
      setTxHash(hash);

    } catch (err: any) {
      console.error(`Error ${action}ing:`, err);
      
      let errorMessage = 'Transaction failed';
      if (err.message?.includes('user rejected')) {
        errorMessage = 'Transaction rejected by user';
      } else if (err.message?.includes('insufficient funds')) {
        errorMessage = 'Insufficient funds for gas';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setProcessingId(null);
      setResolutionType(null);
    }
  };

   if (!address) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 rounded-full bg-yellow-500/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <p className="text-gray-400">Connect your wallet to access admin panel</p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
          </svg>
        </div>
        <p className="text-red-400 font-semibold mb-2">Access Denied</p>
        <p className="text-gray-400 mb-2">Only admin can access this panel</p>
        <div className="text-xs text-gray-500 font-mono space-y-1">
          <p>Your address: {address}</p>
          <p>Admin address: {adminAddress}</p>
          <p>Chain ID: {currentChainId}</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (appeals.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p className="text-gray-400">No pending appeals</p>
        <p className="text-sm text-gray-500 mt-2">All disputes have been resolved</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Pending Appeals</h2>
        <span className="px-3 py-1 bg-red-500/20 text-red-400 text-sm font-semibold rounded-lg">
          {appeals.length} {appeals.length === 1 ? 'Appeal' : 'Appeals'}
        </span>
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
          <div className="flex gap-3">
            <svg className="w-5 h-5 text-red-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-red-400 mb-1">Error</p>
              <p className="text-sm text-red-400">{error}</p>
            </div>
          </div>
        </div>
      )}

      {appeals.map((order) => {
        const isProcessing = processingId === order.id;
        
        return (
          <div key={order.id} className="bg-[#0a1117] border border-red-500/20 rounded-2xl p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-3 py-1 bg-red-500/20 text-red-400 text-xs font-semibold rounded-lg">
                    APPEAL
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(order.updatedAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-gray-400">
                  Order: <span className="text-white font-mono">{order.id.slice(0, 8)}...</span>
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
                <p className="text-white">{CHAIN_NAMES[order.chainId]}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Merchant</p>
                <p className="text-white font-mono text-sm">
                  {order.sender.slice(0, 6)}...{order.sender.slice(-4)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Buyer</p>
                <p className="text-white font-mono text-sm">
                  {order.recipient.slice(0, 6)}...{order.recipient.slice(-4)}
                </p>
              </div>
            </div>

            {isProcessing && txHash && (
              <div className={`mb-4 p-3 rounded-xl ${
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
                    <svg className="animate-spin h-4 w-4 text-blue-400" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                  )}
                  <p className={`text-xs ${
                    txError ? 'text-red-400' : isConfirmed ? 'text-green-400' : 'text-blue-400'
                  }`}>
                    {txError 
                      ? "Transaction failed" 
                      : isConfirmed
                      ? "Confirmed! Updating..."
                      : isConfirming 
                      ? "Waiting for confirmation..." 
                      : "Processing..."}
                  </p>
                </div>
              </div>
            )}

            <div className="flex gap-4 mt-6">
              <button
                onClick={() => handleResolve(order, 'refund')}
                disabled={isProcessing}
                className="flex-1 bg-yellow-500 text-white py-3 rounded-full font-semibold hover:bg-yellow-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isProcessing && resolutionType === 'refund' ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Processing...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                    </svg>
                    Refund to Merchant
                  </>
                )}
              </button>
              <button
                onClick={() => handleResolve(order, 'release')}
                disabled={isProcessing}
                className="flex-1 bg-green-500 text-white py-3 rounded-full font-semibold hover:bg-green-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isProcessing && resolutionType === 'release' ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Processing...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Release to Buyer
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 pt-4 border-t border-white/10">
              <a
                href={`/orders/${order.id}`}
                className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1"
              >
                View full order details
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </a>
            </div>
          </div>
        );
      })}
    </div>
  );
}
