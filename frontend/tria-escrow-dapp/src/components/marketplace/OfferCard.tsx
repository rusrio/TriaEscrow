"use client";

import { useState } from "react";
import Link from "next/link";
import { CHAIN_NAMES } from "@/config/contracts";

type Offer = {
  id: string;
  type: string;
  assetType: string;
  tokenSymbol: string | null;
  amount: string | null;
  description: string | null;
  method: string | null;
  minAmountFiat: string | null;
  maxAmountFiat: string | null;
  fiatCurrency: string | null;
  chainId: number;
  merchant: {
    address: string;
    displayName: string | null;
    avgRatingAsBuyer: number;
    avgRatingAsMerchant: number;
    totalRatingsAsBuyer: number;
    totalRatingsAsMerchant: number;
  };
  stats: {
    completedTrades: number;
    avgRating: number;
    totalRatings: number;
    avgResponseTime: string;
  };
  createdAt: Date;
};

type Props = {
  offer: Offer;
  onAccept: (offer: Offer) => void;
};

export default function OfferCard({ offer, onAccept }: Props) {
  const [isExpanded, setIsExpanded] = useState(false);

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return "text-green-400";
    if (rating >= 4.0) return "text-blue-400";
    if (rating >= 3.5) return "text-yellow-400";
    return "text-orange-400";
  };

  const getRatingStars = (rating: number) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    return "⭐".repeat(fullStars) + (hasHalfStar ? "✨" : "");
  };

  const getBadges = () => {
    const badges = [];
    
    if (offer.stats.completedTrades >= 50) {
      badges.push({ label: "Pro Trader", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" });
    } else if (offer.stats.completedTrades >= 10) {
      badges.push({ label: "Verified", color: "bg-green-500/20 text-green-400 border-green-500/30" });
    }

    if (offer.stats.avgRating >= 4.5) {
      badges.push({ label: "Trusted", color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30" });
    }

    if (offer.stats.avgResponseTime !== 'N/A') {
      badges.push({ label: "Fast", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" });
    }

    return badges;
  };

  return (
    <div className="bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 rounded-2xl p-6 hover:border-purple-500/30 hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300 group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <Link 
            href={`/profile/${offer.merchant.address}`}
            className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-lg hover:scale-110 transition-transform"
          >
            {offer.merchant.address.slice(2, 4).toUpperCase()}
          </Link>
          <div>
            <Link 
              href={`/profile/${offer.merchant.address}`}
              className="text-white font-semibold hover:text-purple-400 transition-colors"
            >
              {offer.merchant.displayName || `${offer.merchant.address.slice(0, 8)}...`}
            </Link>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-sm font-medium ${getRatingColor(offer.stats.avgRating)}`}>
                {offer.stats.avgRating.toFixed(1)} {getRatingStars(offer.stats.avgRating)}
              </span>
              <span className="text-gray-500 text-xs">
                ({offer.stats.totalRatings} reviews)
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-3">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border bg-gray-500/20 text-gray-400 border-gray-500/30`}>
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
          </svg>
          {CHAIN_NAMES[offer.chainId] || `Chain ${offer.chainId}`}
        </span>
      </div>

      {getBadges().length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {getBadges().map((badge, i) => (
            <span
              key={i}
              className={`px-2 py-1 rounded-full text-xs font-medium border ${badge.color}`}
            >
              {badge.label}
            </span>
          ))}
        </div>
      )}

      <div className="space-y-3 mb-4">
        <div className="flex items-center justify-between">
          <span className="text-gray-400 text-sm">Amount</span>
          <div className="text-right">
            <span className="text-white font-bold text-lg">
              {offer.amount || 'N/A'} {offer.tokenSymbol || offer.assetType}
            </span>
            {!offer.tokenSymbol && (
              <p className="text-gray-500 text-xs">{offer.assetType}</p>
            )}
          </div>
        </div>

        {offer.minAmountFiat && offer.maxAmountFiat && (
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-sm">Fiat Range</span>
            <span className="text-white font-medium">
              {offer.minAmountFiat} - {offer.maxAmountFiat} {offer.fiatCurrency}
            </span>
          </div>
        )}

        {offer.method && (
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-sm">Payment Method</span>
            <span className="text-purple-400 font-medium">{offer.method}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-3 border-t border-white/10">
          <div className="text-center">
            <p className="text-gray-500 text-xs">Trades</p>
            <p className="text-white font-semibold">{offer.stats.completedTrades}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-500 text-xs">Response</p>
            <p className="text-white font-semibold">{offer.stats.avgResponseTime}</p>
          </div>
        </div>
      </div>

      {offer.description && (
        <div className="mb-4">
          <p className={`text-gray-400 text-sm ${!isExpanded ? 'line-clamp-2' : ''}`}>
            {offer.description}
          </p>
          {offer.description.length > 100 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-purple-400 text-xs hover:text-purple-300 mt-1"
            >
              {isExpanded ? 'Show less' : 'Show more'}
            </button>
          )}
        </div>
      )}

      <button
        onClick={() => onAccept(offer)}
        className="w-full py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold hover:from-purple-600 hover:to-blue-600 transition-all transform group-hover:scale-[1.02] shadow-lg shadow-purple-500/20 hover:cursor-pointer"
      >
        {'Accept'}
      </button>

      <p className="text-gray-500 text-xs text-center mt-3">
        Posted {new Date(offer.createdAt).toLocaleDateString('en-US', { 
          month: 'short', 
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        })}
      </p>
    </div>
  );
}
