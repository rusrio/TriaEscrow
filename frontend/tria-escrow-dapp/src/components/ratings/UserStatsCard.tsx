"use client";

import { useEffect, useState } from "react";
import { getUserStatsAction } from "./actions";
import UserReputationBadge from "./UserReputationBadge";

type Props = {
  userAddress: string;
};

export default function UserStatsCard({ userAddress }: Props) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [userAddress]);

  const loadStats = async () => {
    setLoading(true);
    const result = await getUserStatsAction(userAddress);
    if (result.ok) {
      setStats(result.stats);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 animate-pulse">
        <div className="h-6 bg-white/10 rounded w-32 mb-4"></div>
        <div className="space-y-3">
          <div className="h-4 bg-white/10 rounded w-full"></div>
          <div className="h-4 bg-white/10 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const badges = [];
  
  if (stats.totalCompleted >= 10) {
    badges.push({ 
      label: "Verified Trader", 
      icon: "✓", 
      color: "bg-green-500/20 text-green-400 border-green-500/30" 
    });
  }
  
  const hasEnoughReviews = (stats.totalRatingsAsBuyer + stats.totalRatingsAsMerchant) >= 5;
  if (hasEnoughReviews && (stats.avgRatingAsBuyer >= 4.5 || stats.avgRatingAsMerchant >= 4.5)) {
    badges.push({ 
      label: "Trusted", 
      icon: "★", 
      color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" 
    });
  }
  
  if (stats.totalCompleted >= 50) {
    badges.push({ 
      label: "Pro Trader", 
      icon: "👑", 
      color: "bg-purple-500/20 text-purple-400 border-purple-500/30" 
    });
  }
  
  const hasResponseData = 
    stats.avgResponseTime !== 'No data' && 
    stats.avgResponseTime !== 'Error';
  
  const isFastResponder = hasResponseData && (
    stats.avgResponseTime.includes('min') || 
    stats.avgResponseTime === '< 1 min' ||
    (stats.avgResponseTime.includes('hour') && parseInt(stats.avgResponseTime) === 1)
  );

  if (isFastResponder) {
    badges.push({ 
      label: "Fast Responder", 
      icon: "⚡", 
      color: "bg-blue-500/20 text-blue-400 border-blue-500/30" 
    });
  }

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
      <h3 className="text-xl font-bold text-white mb-4">Trading Stats</h3>

      {badges.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {badges.map((badge, i) => (
            <span
              key={i}
              className={`px-3 py-1 rounded-full text-xs font-medium border ${badge.color}`}
            >
              {badge.icon} {badge.label}
            </span>
          ))}
        </div>
      )}

      <div className="mb-6">
        <p className="text-gray-400 text-sm mb-2">Reputation as Buyer</p>
        <UserReputationBadge
          score={stats.avgRatingAsBuyer}
          totalRatings={stats.totalRatingsAsBuyer}
          size="lg"
        />
      </div>

      <div className="mb-6">
        <p className="text-gray-400 text-sm mb-2">Reputation as Merchant</p>
        <UserReputationBadge
          score={stats.avgRatingAsMerchant}
          totalRatings={stats.totalRatingsAsMerchant}
          size="lg"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <p className="text-gray-400 text-xs mb-1">Total Trades</p>
          <p className="text-white text-2xl font-bold">{stats.totalCompleted}</p>
        </div>
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <p className="text-gray-400 text-xs mb-1">As Buyer</p>
          <p className="text-white text-2xl font-bold">{stats.completedAsBuyer}</p>
        </div>
        <div className="bg-white/5 rounded-lg p-4 border border-white/10">
          <p className="text-gray-400 text-xs mb-1">As Merchant</p>
          <p className="text-white text-2xl font-bold">{stats.completedAsMerchant}</p>
        </div>
        
        <div className={`bg-white/5 rounded-lg p-4 border ${
          isFastResponder 
            ? 'border-blue-500/30 bg-blue-500/5' 
            : 'border-white/10'
        }`}>
          <p className="text-gray-400 text-xs mb-1 flex items-center gap-1">
            Avg Response
            {isFastResponder && (
              <span className="text-blue-400">⚡</span>
            )}
          </p>
          <p className={`text-lg font-bold ${
            !hasResponseData
              ? 'text-gray-500'
              : isFastResponder
              ? 'text-blue-400'
              : 'text-white'
          }`}>
            {stats.avgResponseTime}
          </p>
        </div>
      </div>
    </div>
  );
}
