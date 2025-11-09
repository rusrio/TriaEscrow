"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { getBuyerAppealsAction } from "./actions";
import { CHAIN_NAMES } from "@/config/contracts";

export default function BuyerAppeals() {
  const router = useRouter();
  const { address } = useAccount();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address) loadOrders();
  }, [address]);

  const loadOrders = async () => {
    if (!address) return;
    setLoading(true);
    const result = await getBuyerAppealsAction(address);
    if (result.ok) setOrders(result.orders || []);
    setLoading(false);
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
        <div className="w-16 h-16 rounded-full bg-orange-500/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <p className="text-gray-400">No appeals in progress</p>
        <p className="text-sm text-gray-500 mt-2">Your disputed orders will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const merchant = order.offer?.merchant;
        const merchantAddress = order.sender;
        const shortAddress = merchantAddress
          ? `${merchantAddress.slice(0, 6)}...${merchantAddress.slice(-4)}`
          : "Unknown";

        return (
          <div key={order.id} className="bg-[#0a1117] border border-orange-500/30 rounded-2xl p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-3 py-1 text-xs font-semibold rounded-lg bg-orange-500/20 text-orange-400">
                    UNDER APPEAL
                  </span>
                  <span className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-400">
                  Merchant: <span className="text-white font-mono">{merchant?.displayName || shortAddress}</span>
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

            <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 mb-4">
              <div className="flex gap-3">
                <svg className="w-5 h-5 text-orange-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <div>
                  <p className="text-sm text-orange-400 font-medium mb-1">Under admin review</p>
                  <p className="text-xs text-orange-400/80">An admin is reviewing this case. Funds are frozen until resolution.</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => router.push(`/orders/${order.id}`)}
              className="w-full bg-white/5 text-white py-3 rounded-full font-semibold hover:bg-white/10 transition-all flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              View Details & Chat
            </button>

            {order.offer?.description && (
              <p className="text-xs text-gray-500 mt-4 pt-4 border-t border-white/10">{order.offer.description}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
