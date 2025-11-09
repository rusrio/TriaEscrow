"use client";

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { appealOrderAction } from "./actions";
import { ESCROW_ABI } from "@/config/contracts";

type Props = {
  order: any;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AppealModal({ order, onClose, onSuccess }: Props) {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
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
    const handleConfirmation = async () => {
      if (isConfirmed && txHash && address) {
        console.log('Appeal confirmed on-chain, updating database...');
        
        const result = await appealOrderAction({
          orderId: order.id,
          appealedBy: address,
          reason: reason.trim(),
        });

        if (result.ok) {
          onSuccess();
        } else {
          setError(result.error || "Failed to update order");
        }
        
        setLoading(false);
        setTxHash(null);
      }
    };

    handleConfirmation();
  }, [isConfirmed, txHash, address, order.id, reason, onSuccess]);

  useEffect(() => {
    if (txError && txHash) {
      console.error('Appeal transaction failed:', txErrorDetails);
      setError(`Transaction failed: ${txErrorDetails?.message || 'Unknown error'}`);
      setLoading(false);
      setTxHash(null);
    }
  }, [txError, txHash, txErrorDetails]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!reason.trim()) {
      setError("Please provide a reason for the appeal");
      return;
    }

    if (!address) return;

    setLoading(true);
    setError("");

    try {
      const hash = await writeContractAsync({
        address: order.contractAddr as `0x${string}`,
        abi: ESCROW_ABI,
        functionName: 'appealEscrow',
        args: [order.orderIdOnChain || 1],
      });

      console.log('Appeal transaction sent:', hash);
      setTxHash(hash);

    } catch (err: any) {
      console.error('Error appealing:', err);
      
      let errorMessage = 'Transaction failed';
      if (err.message?.includes('user rejected')) {
        errorMessage = 'Transaction rejected by user';
      } else if (err.message?.includes('insufficient funds')) {
        errorMessage = 'Insufficient funds for gas';
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#0a0e12] border border-white/10 rounded-2xl p-6 w-full max-w-lg">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
              <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Open Appeal</h2>
              <p className="text-sm text-gray-400">Order #{order.id.slice(0, 8)}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-gray-400 hover:text-white transition-colors disabled:opacity-50"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-6">
          <div className="flex gap-3">
            <svg className="w-5 h-5 text-yellow-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm text-yellow-400 font-medium mb-1">
                Important Notice
              </p>
              <p className="text-xs text-yellow-400/80">
                Opening an appeal will freeze the escrow. An admin will review your case and make a decision. 
                Please provide a clear and honest reason.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Reason for Appeal *
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why you're opening this appeal..."
              rows={5}
              disabled={loading || isConfirming}
              className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-white/20 disabled:opacity-50 resize-none"
              required
              maxLength={500}
            />
            <p className="text-xs text-gray-500 mt-2">
              {reason.length}/500 characters
            </p>
          </div>

          {loading && txHash && (
            <div className={`p-3 rounded-xl ${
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

          {error && !loading && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-6 py-3 bg-white/5 text-white rounded-full font-semibold hover:bg-white/10 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !reason.trim()}
              className="flex-1 px-6 py-3 bg-red-500 text-white rounded-full font-semibold hover:bg-red-600 transition-all disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {isConfirming ? "Confirming..." : "Processing..."}
                </span>
              ) : (
                "Submit Appeal"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
