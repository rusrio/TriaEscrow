"use client";

import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { getMerchantCompletedOrdersAction } from "./actions";
import { CHAIN_NAMES } from "@/config/contracts";

export default function MerchantCompletedOrders() {
  const { address } = useAccount();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address) loadOrders();
  }, [address]);

  const loadOrders = async () => {
    if (!address) return;
    setLoading(true);
    const result = await getMerchantCompletedOrdersAction(address);
    if (result.ok) setOrders(result.orders || []);
    setLoading(false);
  };

  if (loading) return <Skeleton />;
  if (orders.length === 0)
    return (
      <div className="text-center py-12 text-gray-400">
        No completed sales yet.
      </div>
    );

  return (
    <div className="space-y-4">
      {orders.map(order => (
        <div key={order.id} className="bg-[#0a1117] border border-white/10 rounded-2xl p-5">
          <div className="flex justify-between mb-2">
            <span className="font-mono text-xs">{order.id.slice(0, 10)}</span>
            <span className={`text-xs capitalize font-semibold ${
              order.status === 'RELEASED' ? 'text-green-400' :
              order.status === 'REFUNDED' ? 'text-yellow-400' :
              'text-red-400'
            }`}>{order.status}</span>
          </div>
          <div className="flex justify-between items-center">
            <div>
              <p className="text-white font-medium">{order.amount} {order.assetType}</p>
              <div className="text-gray-400 text-xs">{CHAIN_NAMES[order.chainId]}</div>
              <div className="text-gray-400 text-xs">With: {order.user?.displayName || order.recipient.slice(0,9)}</div>
            </div>
            <div className="text-gray-400 text-xs">{new Date(order.createdAt).toLocaleString()}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Skeleton() {
  return <div className="h-32 animate-pulse bg-[#181A20] rounded-xl" />;
}
