"use client";

import { useRouter } from "next/navigation";
import { CHAIN_NAMES } from "@/config/contracts";

type Order = {
  id: string;
  status: string;
  amount: string;
  assetType: string;
  chainId: number;
  orderIdOnChain?: string | null;
  createdAt: Date;
  sender: string;
  recipient: string;
  offer?: {
    merchant?: {
      displayName?: string | null;
    };
    method?: string;
  };
  user?: {
    displayName?: string | null;
  };
};

type Props = {
  order: Order;
  userRole: "buyer" | "merchant";
};

const statusConfig = {
  PENDING: { label: "Pending", color: "bg-gray-500/20 text-gray-400 border-gray-500/30" },
  CREATED: { label: "Created", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  FIAT_PAID: { label: "Payment Sent", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  RELEASED: { label: "Completed", color: "bg-green-500/20 text-green-400 border-green-500/30" },
  APPEAL: { label: "In Dispute", color: "bg-red-500/20 text-red-400 border-red-500/30" },
  CANCELLED: { label: "Cancelled", color: "bg-gray-500/20 text-gray-400 border-gray-500/30" },
  REFUNDED: { label: "Refunded", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
};

export default function OrderCard({ order, userRole }: Props) {
  const router = useRouter();
  const status = statusConfig[order.status as keyof typeof statusConfig] || statusConfig.PENDING;

  const getCounterparty = () => {
    if (userRole === "buyer") {
      return order.offer?.merchant?.displayName || `${order.sender.slice(0, 6)}...${order.sender.slice(-4)}`;
    }
    return order.user?.displayName || `${order.recipient.slice(0, 6)}...${order.recipient.slice(-4)}`;
  };

  const getActionNeeded = () => {
    if (userRole === "buyer" && order.status === "CREATED") {
      return "⏳ Send fiat payment";
    }
    if (userRole === "merchant" && order.status === "FIAT_PAID") {
      return "✅ Release funds";
    }
    if (userRole === "merchant" && order.status === "PENDING") {
      return "💰 Fund escrow";
    }
    return null;
  };

  const actionNeeded = getActionNeeded();

  return (
    <button
      onClick={() => router.push(`/orders/${order.id}`)}
      className="w-full bg-white/5 hover:bg-white/[0.07] border border-white/10 rounded-2xl p-6 transition-all text-left group"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${status.color}`}>
              {status.label}
            </span>
            {actionNeeded && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse">
                {actionNeeded}
              </span>
            )}
          </div>
          <p className="text-white font-semibold text-lg">
            {order.amount} {order.assetType}
          </p>
        </div>
        <svg className="w-5 h-5 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-gray-400 text-xs mb-1">Order ID</p>
          <p className="text-white text-sm font-mono">
            #{order.orderIdOnChain || order.id.slice(0, 8)}
          </p>
        </div>
        <div>
          <p className="text-gray-400 text-xs mb-1">Network</p>
          <p className="text-white text-sm">{CHAIN_NAMES[order.chainId]}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs mb-1">{userRole === "buyer" ? "Merchant" : "Buyer"}</p>
          <p className="text-white text-sm truncate">{getCounterparty()}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs mb-1">Date</p>
          <p className="text-white text-sm">
            {new Date(order.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {order.offer?.method && (
        <div className="bg-white/5 rounded-lg px-3 py-2 border border-white/10">
          <p className="text-gray-400 text-xs">Payment Method</p>
          <p className="text-white text-sm">{order.offer.method}</p>
        </div>
      )}
    </button>
  );
}
