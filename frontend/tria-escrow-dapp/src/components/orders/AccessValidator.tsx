"use client";

import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Props = {
  order: any;
  adminAddress: string;
  children: React.ReactNode;
};

export default function AccessValidator({ order, adminAddress, children }: Props) {
  const { address, isConnected } = useAccount();
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (isConnected && address) {
      setIsChecking(false);
    } else if (!isConnected) {
      setIsChecking(false);
    }
  }, [isConnected, address]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Checking access...</p>
        </div>
      </div>
    );
  }

  if (!isConnected || !address) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-red-500/10 border border-red-500/20 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Wallet Not Connected</h2>
          <p className="text-gray-400 mb-6">
            Please connect your wallet to access this order.
          </p>
          <button
            onClick={() => router.push('/orders')}
            className="px-6 py-3 bg-purple-500 text-white rounded-xl font-semibold hover:bg-purple-600 transition-all"
          >
            Go to My Orders
          </button>
        </div>
      </div>
    );
  }

  const isBuyer = address.toLowerCase() === order.recipient.toLowerCase();
  const isMerchant = address.toLowerCase() === order.sender.toLowerCase();
  const isAdmin = address.toLowerCase() === adminAddress.toLowerCase();
  const hasAccess = isBuyer || isMerchant || isAdmin;

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-orange-500/10 border border-orange-500/20 rounded-2xl p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-orange-500/20 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
          <p className="text-gray-400 mb-2">
            You don't have permission to view this order.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Only the buyer, merchant, and administrators can access order details.
          </p>
          
          <div className="bg-white/5 rounded-lg p-4 mb-6 text-left">
            <p className="text-xs text-gray-400 mb-1">Your Address:</p>
            <p className="text-xs font-mono text-white break-all">{address}</p>
            <div className="mt-3 pt-3 border-t border-white/10">
              <p className="text-xs text-gray-400 mb-1">Authorized Addresses:</p>
              <p className="text-xs text-gray-500">Buyer: {order.recipient.slice(0, 8)}...{order.recipient.slice(-6)}</p>
              <p className="text-xs text-gray-500">Merchant: {order.sender.slice(0, 8)}...{order.sender.slice(-6)}</p>
              <p className="text-xs text-gray-500">Admin: {adminAddress.slice(0, 8)}...{adminAddress.slice(-6)}</p>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => router.push('/marketplace')}
              className="flex-1 px-4 py-3 bg-white/10 text-white rounded-xl font-semibold hover:bg-white/20 transition-all"
            >
              Marketplace
            </button>
            <button
              onClick={() => router.push('/orders')}
              className="flex-1 px-4 py-3 bg-purple-500 text-white rounded-xl font-semibold hover:bg-purple-600 transition-all"
            >
              My Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
