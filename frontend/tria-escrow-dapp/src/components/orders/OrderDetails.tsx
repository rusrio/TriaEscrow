"use client";

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CHAIN_NAMES, ESCROW_ABI } from "@/config/contracts";
import { releaseEscrowAction, markOrderAsPaidAction } from "./actions";
import { checkIfOrderCanBeRatedAction } from "@/components/ratings/actions";
import AppealModal from "./AppealModal";
import RatingModal from "@/components/ratings/RatingModal";

type Props = {
  order: any;
};

export default function OrderDetails({ order }: Props) {
  const { address } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [txHash, setTxHash] = useState<string | null>(null);
  const [actionType, setActionType] = useState<'mark_paid' | 'release' | null>(null);
  const [showAppealModal, setShowAppealModal] = useState(false);
  
  const [canRate, setCanRate] = useState(false);
  const [ratingTarget, setRatingTarget] = useState<string>("");
  const [ratingRole, setRatingRole] = useState<"BUYER" | "MERCHANT">("BUYER");
  const [showRatingModal, setShowRatingModal] = useState(false);

  const { 
    isLoading: isConfirming, 
    isSuccess: isConfirmed,
    isError: txError,
    error: txErrorDetails 
  } = useWaitForTransactionReceipt({
    hash: txHash as `0x${string}` | undefined,
  });

  const isMerchant = address?.toLowerCase() === order.sender.toLowerCase();
  const isBuyer = address?.toLowerCase() === order.recipient.toLowerCase();

  useEffect(() => {
    const handleConfirmation = async () => {
      if (isConfirmed && txHash && actionType) {
        console.log('✅ Transaction confirmed on-chain:', txHash);

        try {
          if (actionType === 'mark_paid') {
            await markOrderAsPaidAction(order.id);
          } else if (actionType === 'release') {
            await releaseEscrowAction(order.id);
          }

          console.log('✅ Database updated successfully');
          
          setTimeout(() => {
            window.location.reload();
          }, 1000);

        } catch (err: any) {
          console.error('Error updating database:', err);
          setError(`Transaction confirmed but database update failed: ${err.message}`);
        }

        setTxHash(null);
        setActionType(null);
        setLoading(false);
      }
    };

    handleConfirmation();
  }, [isConfirmed, txHash, actionType]);

  useEffect(() => {
    if (txError && txHash) {
      console.error('Transaction failed on-chain:', txErrorDetails);
      
      let errorMessage = 'Transaction failed on blockchain';
      
      if (txErrorDetails?.message?.includes('user rejected')) {
        errorMessage = 'Transaction rejected by user';
      } else if (txErrorDetails?.message?.includes('insufficient funds')) {
        errorMessage = 'Insufficient funds for gas';
      } else if (txErrorDetails?.message) {
        errorMessage = txErrorDetails.message;
      }
      
      setError(errorMessage);
      setTxHash(null);
      setActionType(null);
      setLoading(false);
    }
  }, [txError, txHash]);

  useEffect(() => {
    if (address && order.status === 'RELEASED') {
      checkRatingEligibility();
    }
  }, [address, order.status]);

  const checkRatingEligibility = async () => {
  if (!address) return;
  
  const result = await checkIfOrderCanBeRatedAction(order.id, address);
  if (result.ok && result.canRate && result.role) {
    setCanRate(true);
    setRatingTarget(result.targetAddress!);
    const role = result.role as "BUYER" | "MERCHANT";
    if (role === "BUYER" || role === "MERCHANT") {
      setRatingRole(role);
    }
  }
};

  const handleMarkAsPaid = async () => {
    if (!address || order.status !== 'CREATED') return;

    setLoading(true);
    setError("");
    setTxHash(null);
    setActionType('mark_paid');

    try {
      const hash = await writeContractAsync({
        address: order.contractAddr as `0x${string}`,
        abi: ESCROW_ABI,
        functionName: 'markEscrowAsPaid',
        args: [order.orderIdOnChain || 1],
      });

      console.log('📝 Transaction sent:', hash);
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
      setLoading(false);
      setActionType(null);
    }
  };

  const handleReleaseEscrow = async () => {
    if (!address || order.status !== 'FIAT_PAID') return;

    setLoading(true);
    setError("");
    setTxHash(null);
    setActionType('release');

    try {
      const orderIdOnChain = order.orderIdOnChain || 1;

      const hash = await writeContractAsync({
        address: order.contractAddr as `0x${string}`,
        abi: ESCROW_ABI,
        functionName: 'releaseEscrow',
        args: [orderIdOnChain],
      });

      console.log('📝 Transaction sent:', hash);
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
      setLoading(false);
      setActionType(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20';
      case 'CREATED':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/20';
      case 'FIAT_PAID':
        return 'bg-green-500/20 text-green-400 border-green-500/20';
      case 'APPEAL':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/20';
      case 'RELEASED':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/20';
      case 'CANCELLED':
      case 'REFUNDED':
        return 'bg-red-500/20 text-red-400 border-red-500/20';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/20';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'Waiting for Merchant';
      case 'CREATED':
        return 'Escrow Funded';
      case 'FIAT_PAID':
        return 'Payment Confirmed';
      case 'APPEAL':
        return 'Under Appeal';
      case 'RELEASED':
        return 'Completed';
      case 'CANCELLED':
        return 'Cancelled';
      case 'REFUNDED':
        return 'Refunded';
      default:
        return status;
    }
  };

  return (
    <div className="space-y-6">
      <div className={`border rounded-xl p-4 ${getStatusColor(order.status)}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium mb-1">Order Status</p>
            <p className="text-2xl font-bold">{getStatusText(order.status)}</p>
          </div>
          <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
            {order.status === 'RELEASED' ? (
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : order.status === 'APPEAL' ? (
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            ) : (
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>
        </div>
      </div>

      <div className="bg-[#0a1117] border border-white/10 rounded-2xl p-5">
        <h3 className="text-white font-semibold mb-4">Order Information</h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-sm text-gray-400">Order ID</span>
            <span className="text-white font-mono text-sm">{order.id}</span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-sm text-gray-400">Amount</span>
            <span className="text-white font-medium">{order.amount} {order.assetType}</span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-sm text-gray-400">Network</span>
            <span className="text-white font-medium">{CHAIN_NAMES[order.chainId]}</span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-sm text-gray-400">Created</span>
            <span className="text-white">{new Date(order.createdAt).toLocaleString()}</span>
          </div>

          {order.offer?.method && (
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <span className="text-sm text-gray-400">Payment Method</span>
              <span className="text-white font-medium">{order.offer.method}</span>
            </div>
          )}

          {order.txHash && (
            <div className="flex items-start justify-between">
              <span className="text-sm text-gray-400">Transaction</span>
              <a 
                href={`https://etherscan.io/tx/${order.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-400 hover:text-purple-300 font-mono text-sm break-all text-right max-w-[60%]"
              >
                {order.txHash}
              </a>
            </div>
          )}
        </div>
      </div>

      <div className="bg-[#0a1117] border border-white/10 rounded-2xl p-5">
        <h3 className="text-white font-semibold mb-4">Participants</h3>
        
        <div className="space-y-4">
          <div>
            <p className="text-xs text-gray-400 mb-2">Merchant (Seller)</p>
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                <span className="text-white font-bold text-sm">
                  {order.sender.slice(2, 4).toUpperCase()}
                </span>
              </div>
              <div className="flex-1">
                <a 
                  href={`/profile/${order.sender}`}
                  className="text-white font-medium hover:text-purple-400 transition-colors"
                >
                  {order.offer?.merchant?.displayName || 'Merchant'}
                </a>
                <p className="text-xs text-gray-400 font-mono">
                  {order.sender}
                </p>
              </div>
              {isMerchant && (
                <span className="px-2 py-1 bg-purple-500/20 text-purple-400 text-xs rounded">You</span>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs text-gray-400 mb-2">Buyer</p>
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-teal-500 flex items-center justify-center">
                <span className="text-white font-bold text-sm">
                  {order.recipient.slice(2, 4).toUpperCase()}
                </span>
              </div>
              <div className="flex-1">
                <a 
                  href={`/profile/${order.recipient}`}
                  className="text-white font-medium hover:text-purple-400 transition-colors"
                >
                  {order.user?.displayName || 'Buyer'}
                </a>
                <p className="text-xs text-gray-400 font-mono">
                  {order.recipient}
                </p>
              </div>
              {isBuyer && (
                <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded">You</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {loading && txHash && (
        <div className={`p-4 rounded-xl ${
          txError 
            ? 'bg-red-500/10 border border-red-500/20'
            : isConfirmed
            ? 'bg-green-500/10 border border-green-500/20'
            : 'bg-blue-500/10 border border-blue-500/20'
        }`}>
          <div className="flex items-center gap-2 mb-2">
            {txError ? (
              <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : isConfirmed ? (
              <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className={`animate-spin h-5 w-5 ${isConfirming ? 'text-blue-400' : 'text-yellow-400'}`} fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            )}
            <p className={`text-sm font-medium ${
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
          <p className="text-xs text-gray-400 font-mono break-all">
            Tx: {txHash}
          </p>
        </div>
      )}

      {error && !loading && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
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

      {canRate && (
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-purple-400 font-semibold mb-1">
                Rate this {ratingRole === 'BUYER' ? 'Buyer' : 'Merchant'}
              </h3>
              <p className="text-gray-300 text-sm mb-3">
                Share your experience to help build trust in the community
              </p>
              <button
                onClick={() => setShowRatingModal(true)}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg font-semibold hover:bg-purple-600 transition-all"
              >
                Leave a Rating
              </button>
            </div>
          </div>
        </div>
      )}

      {isBuyer && order.status === 'CREATED' && (
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-5">
          <div className="flex gap-3 mb-4">
            <svg className="w-5 h-5 text-blue-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <p className="text-sm text-blue-400 font-medium mb-1">
                Ready to send payment?
              </p>
              <p className="text-xs text-blue-400/80 mb-4">
                Contact the merchant using {order.offer?.method} and complete the fiat payment. Once sent, confirm below.
              </p>
            </div>
          </div>

          <button
            onClick={handleMarkAsPaid}
            disabled={loading || isConfirming}
            className="w-full bg-blue-500 text-white py-3 rounded-full font-semibold hover:bg-blue-600 transition-all disabled:opacity-50"
          >
            {loading || isConfirming ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {isConfirming ? "Confirming on blockchain..." : "Processing..."}
              </span>
            ) : (
              "Confirm Payment Sent"
            )}
          </button>
        </div>
      )}

      {isMerchant && order.status === 'FIAT_PAID' && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-5">
          <div className="flex gap-3 mb-4">
            <svg className="w-5 h-5 text-green-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <p className="text-sm text-green-400 font-medium mb-1">
                Payment Confirmed
              </p>
              <p className="text-xs text-green-400/80 mb-4">
                The buyer has marked the payment as sent. Verify you received it and release the escrow.
              </p>
            </div>
          </div>

          <button
            onClick={handleReleaseEscrow}
            disabled={loading || isConfirming}
            className="w-full bg-green-500 text-white py-3 rounded-full font-semibold hover:bg-green-600 transition-all disabled:opacity-50"
          >
            {loading || isConfirming ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 714 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {isConfirming ? "Confirming on blockchain..." : "Processing..."}
              </span>
            ) : (
              "Release Escrow"
            )}
          </button>
        </div>
      )}

      {(isMerchant || isBuyer) && (order.status === 'CREATED' || order.status === 'FIAT_PAID') && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-5">
          <div className="flex gap-3 mb-4">
            <svg className="w-5 h-5 text-red-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="flex-1">
              <p className="text-sm text-red-400 font-medium mb-1">
                Having issues with this trade?
              </p>
              <p className="text-xs text-red-400/80 mb-4">
                If there's a problem with the transaction, you can open an appeal. An admin will review and resolve the dispute.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowAppealModal(true)}
            className="w-full bg-red-500 text-white py-3 rounded-full font-semibold hover:bg-red-600 transition-all"
          >
            Open Appeal
          </button>
        </div>
      )}

      {order.status === 'APPEAL' && (
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-5">
          <div className="flex gap-3">
            <svg className="w-5 h-5 text-orange-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="text-sm text-orange-400 font-medium mb-1">
                Appeal in Progress
              </p>
              <p className="text-xs text-orange-400/80">
                This order is under review by an administrator. The escrow is frozen until the dispute is resolved.
              </p>
            </div>
          </div>
        </div>
      )}

      {order.offer?.description && (
        <div className="bg-[#0a1117] border border-white/10 rounded-2xl p-5">
          <h3 className="text-white font-semibold mb-3">Offer Description</h3>
          <p className="text-sm text-gray-400 leading-relaxed">
            {order.offer.description}
          </p>
        </div>
      )}

      {showRatingModal && address && (
        <RatingModal
          orderId={order.id}
          fromUserAddress={address}
          targetAddress={ratingTarget}
          role={ratingRole}
          onClose={() => setShowRatingModal(false)}
          onSuccess={() => {
            setCanRate(false);
            setShowRatingModal(false);
          }}
        />
      )}

      {showAppealModal && (
        <AppealModal
          order={order}
          onClose={() => setShowAppealModal(false)}
          onSuccess={() => {
            setShowAppealModal(false);
            window.location.reload();
          }}
        />
      )}
    </div>
  );
}
