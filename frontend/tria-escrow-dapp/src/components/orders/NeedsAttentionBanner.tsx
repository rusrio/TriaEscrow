"use client";

import { useRouter } from "next/navigation";

type Order = {
  id: string;
  status: string;
  amount: string;
  assetType: string;
  orderIdOnChain?: string | null;
};

type Props = {
  orders: Order[];
  userRole: "buyer" | "merchant";
};

export default function NeedsAttentionBanner({ orders, userRole }: Props) {
  const router = useRouter();

  if (orders.length === 0) return null;

  const getMessage = () => {
    if (userRole === "buyer") {
      return "You have orders waiting for payment confirmation";
    }
    return "You have orders waiting for your response";
  };

  return (
    <div className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-2xl p-6 mb-8">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="text-amber-400 font-semibold mb-1">⚠️ Needs Your Attention ({orders.length})</h3>
          <p className="text-gray-300 text-sm mb-4">{getMessage()}</p>
          <div className="space-y-2">
            {orders.slice(0, 3).map((order) => (
              <button
                key={order.id}
                onClick={() => router.push(`/orders/${order.id}`)}
                className="w-full bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl p-3 transition-all text-left group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium text-sm">
                      Order #{order.orderIdOnChain || order.id.slice(0, 8)}
                    </p>
                    <p className="text-gray-400 text-xs mt-1">
                      {order.amount} {order.assetType}
                    </p>
                  </div>
                  <svg className="w-5 h-5 text-gray-400 group-hover:text-white group-hover:translate-x-1 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>
            ))}
            {orders.length > 3 && (
              <p className="text-gray-400 text-xs text-center mt-2">
                + {orders.length - 3} more orders need attention
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
