"use client";

import { Suspense, useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { getOrdersStatsAction } from "@/components/orders/actions";
import OrdersStatsCard from "@/components/orders/OrdersStatsCard";
import NeedsAttentionBanner from "@/components/orders/NeedsAttentionBanner";
import OrderCard from "@/components/orders/OrderCard";
import MerchantPendingOrders from "@/components/orders/MerchantPendingOrders";
import MerchantActiveOrders from "@/components/orders/MerchantActiveOrders";
import MerchantCompletedOrders from "@/components/orders/MerchantCompletedOrders";
import BuyerActiveOrders from "@/components/orders/BuyerActiveOrders";
import BuyerCompletedOrders from "@/components/orders/BuyerCompletedOrders";
import BuyerAppeals from "@/components/orders/BuyerAppeals";
import MerchantAppeals from "@/components/orders/MerchantAppeals";

type RoleType = "buyer" | "seller";
type BuyerTabType = "active" | "appeals" | "completed";
type SellerTabType = "pending" | "active" | "appeals" | "completed";

export default function OrdersPage() {
  const { address, isConnected } = useAccount();
  const [role, setRole] = useState<RoleType>("buyer");
  const [buyerTab, setBuyerTab] = useState<BuyerTabType>("active");
  const [sellerTab, setSellerTab] = useState<SellerTabType>("pending");
  const [stats, setStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (address) {
      loadStats();
    }
  }, [address]);

  const loadStats = async () => {
    if (!address) return;
    setLoadingStats(true);
    const result = await getOrdersStatsAction(address);
    if (result.ok && result.stats) {
      setStats(result.stats);
    }
    setLoadingStats(false);
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-[#0a0e12] text-white pt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold mb-2">Connect Your Wallet</h2>
            <p className="text-gray-400">Please connect your wallet to view your orders</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0e12] text-white pt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">My Orders</h1>
            <p className="text-gray-400">Manage your trades and transactions</p>
          </div>
        </div>

        {/* Stats Overview Dashboard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {role === "buyer" ? (
            <>
              <OrdersStatsCard
                title="Active Purchases"
                count={stats?.buyer.active || 0}
                color="blue"
                loading={loadingStats}
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                }
              />
              <OrdersStatsCard
                title="Completed"
                count={stats?.buyer.completed || 0}
                color="green"
                loading={loadingStats}
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
              />
              <OrdersStatsCard
                title="In Dispute"
                count={stats?.buyer.appeals || 0}
                color="red"
                loading={loadingStats}
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                }
              />
              <OrdersStatsCard
                title="Total Orders"
                count={stats?.buyer.total || 0}
                color="purple"
                loading={loadingStats}
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                }
              />
            </>
          ) : (
            <>
              <OrdersStatsCard
                title="Pending Accept"
                count={stats?.merchant.pending || 0}
                color="amber"
                loading={loadingStats}
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
              />
              <OrdersStatsCard
                title="Active Sales"
                count={stats?.merchant.active || 0}
                color="blue"
                loading={loadingStats}
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                }
              />
              <OrdersStatsCard
                title="Completed"
                count={stats?.merchant.completed || 0}
                color="green"
                loading={loadingStats}
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                }
              />
              <OrdersStatsCard
                title="In Dispute"
                count={stats?.merchant.appeals || 0}
                color="red"
                loading={loadingStats}
                icon={
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                }
              />
            </>
          )}
        </div>

        {/* Needs Attention Banner */}
        {!loadingStats && stats && (
          <>
            {role === "buyer" && stats.buyer.needsAttention.length > 0 && (
              <NeedsAttentionBanner
                orders={stats.buyer.needsAttention}
                userRole="buyer"
              />
            )}
            {role === "seller" && stats.merchant.needsAttention.length > 0 && (
              <NeedsAttentionBanner
                orders={stats.merchant.needsAttention}
                userRole="merchant"
              />
            )}
          </>
        )}

        {/* Toggle: Buyer / Seller */}
        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setRole("buyer")}
            className={`flex-1 sm:flex-none px-6 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
              role === "buyer"
                ? "bg-purple-500 text-white shadow-lg shadow-purple-500/30"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            As Buyer
          </button>
          <button
            onClick={() => setRole("seller")}
            className={`flex-1 sm:flex-none px-6 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
              role === "seller"
                ? "bg-purple-500 text-white shadow-lg shadow-purple-500/30"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            As Seller
          </button>
        </div>

        {/* Tabs - Buyer View */}
        {role === "buyer" && (
          <>
            <div className="flex flex-wrap gap-2 mb-8 overflow-x-auto pb-2">
              <TabButton
                active={buyerTab === "active"}
                onClick={() => setBuyerTab("active")}
                count={stats?.buyer.active}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                }
              >
                Active
              </TabButton>
              <TabButton
                active={buyerTab === "appeals"}
                onClick={() => setBuyerTab("appeals")}
                count={stats?.buyer.appeals}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                }
              >
                Disputes
              </TabButton>
              <TabButton
                active={buyerTab === "completed"}
                onClick={() => setBuyerTab("completed")}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
              >
                History
              </TabButton>
            </div>

            <div>
              {buyerTab === "active" && (
                <Suspense fallback={<LoadingSkeleton />}>
                  <BuyerActiveOrders />
                </Suspense>
              )}
              {buyerTab === "appeals" && (
                <Suspense fallback={<LoadingSkeleton />}>
                  <BuyerAppeals />
                </Suspense>
              )}
              {buyerTab === "completed" && (
                <Suspense fallback={<LoadingSkeleton />}>
                  <BuyerCompletedOrders />
                </Suspense>
              )}
            </div>
          </>
        )}

        {/* Tabs - Seller View */}
        {role === "seller" && (
          <>
            <div className="flex flex-wrap gap-2 mb-8 overflow-x-auto pb-2">
              <TabButton
                active={sellerTab === "pending"}
                onClick={() => setSellerTab("pending")}
                count={stats?.merchant.pending}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
              >
                To Accept
              </TabButton>
              <TabButton
                active={sellerTab === "active"}
                onClick={() => setSellerTab("active")}
                count={stats?.merchant.active}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                }
              >
                Active
              </TabButton>
              <TabButton
                active={sellerTab === "appeals"}
                onClick={() => setSellerTab("appeals")}
                count={stats?.merchant.appeals}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                }
              >
                Disputes
              </TabButton>
              <TabButton
                active={sellerTab === "completed"}
                onClick={() => setSellerTab("completed")}
                icon={
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                }
              >
                History
              </TabButton>
            </div>

            <div>
              {sellerTab === "pending" && (
                <Suspense fallback={<LoadingSkeleton />}>
                  <MerchantPendingOrders />
                </Suspense>
              )}
              {sellerTab === "active" && (
                <Suspense fallback={<LoadingSkeleton />}>
                  <MerchantActiveOrders />
                </Suspense>
              )}
              {sellerTab === "appeals" && (
                <Suspense fallback={<LoadingSkeleton />}>
                  <MerchantAppeals />
                </Suspense>
              )}
              {sellerTab === "completed" && (
                <Suspense fallback={<LoadingSkeleton />}>
                  <MerchantCompletedOrders />
                </Suspense>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      className={`px-6 py-3 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-2 ${
        active
          ? "bg-white text-black shadow-sm"
          : "bg-white/10 text-white hover:bg-white/20"
      }`}
      type="button"
      onClick={onClick}
    >
      {icon}
      {children}
      {count !== undefined && count > 0 && (
        <span className={`ml-1 px-2 py-0.5 rounded-full text-xs font-bold ${
          active ? "bg-black text-white" : "bg-white/20 text-white"
        }`}>
          {count}
        </span>
      )}
    </button>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-6 animate-pulse">
          <div className="flex items-start justify-between mb-4">
            <div className="flex gap-2">
              <div className="h-6 bg-white/10 rounded-full w-20"></div>
              <div className="h-6 bg-white/10 rounded-full w-24"></div>
            </div>
            <div className="h-5 w-5 bg-white/10 rounded"></div>
          </div>
          <div className="h-4 bg-white/10 rounded w-32 mb-4"></div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="h-3 bg-white/10 rounded w-full"></div>
            <div className="h-3 bg-white/10 rounded w-full"></div>
            <div className="h-3 bg-white/10 rounded w-full"></div>
            <div className="h-3 bg-white/10 rounded w-full"></div>
          </div>
          <div className="h-10 bg-white/10 rounded-lg w-full"></div>
        </div>
      ))}
    </div>
  );
}
