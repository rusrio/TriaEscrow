"use client";

import { useEffect, useState } from "react";
import { getUserRatingsAction } from "./actions";

type Props = {
  userAddress: string;
  role?: "BUYER" | "MERCHANT";
};

export default function RatingsList({ userAddress, role }: Props) {
  const [ratings, setRatings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRatings();
  }, [userAddress, role]);

  const loadRatings = async () => {
    setLoading(true);
    const result = await getUserRatingsAction(userAddress, role);
    if (result.ok) {
      setRatings(result.ratings || []);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-4 animate-pulse">
            <div className="h-4 bg-white/10 rounded w-32 mb-2"></div>
            <div className="h-3 bg-white/10 rounded w-full mb-2"></div>
            <div className="h-3 bg-white/10 rounded w-3/4"></div>
          </div>
        ))}
      </div>
    );
  }

  if (ratings.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-12 h-12 rounded-full bg-gray-500/10 flex items-center justify-center mx-auto mb-3">
          <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        </div>
        <p className="text-gray-400">No reviews yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {ratings.map((rating) => (
        <div key={rating.id} className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/[0.07] transition-all">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-white font-medium text-sm">
                {rating.fromUser.displayName || `${rating.fromUser.address.slice(0, 6)}...${rating.fromUser.address.slice(-4)}`}
              </p>
              <p className="text-gray-500 text-xs">
                {new Date(rating.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <svg className="w-4 h-4 text-yellow-400 fill-current" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
              <span className="text-white font-semibold">{rating.overallScore.toFixed(1)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="bg-white/5 rounded-lg p-2 text-center">
              <p className="text-gray-400 text-xs mb-1">Communication</p>
              <p className="text-white text-sm font-semibold">{rating.communicationScore}/5</p>
            </div>
            <div className="bg-white/5 rounded-lg p-2 text-center">
              <p className="text-gray-400 text-xs mb-1">Speed</p>
              <p className="text-white text-sm font-semibold">{rating.speedScore}/5</p>
            </div>
            <div className="bg-white/5 rounded-lg p-2 text-center">
              <p className="text-gray-400 text-xs mb-1">Trust</p>
              <p className="text-white text-sm font-semibold">{rating.trustScore}/5</p>
            </div>
          </div>

          {rating.comment && (
            <p className="text-gray-300 text-sm leading-relaxed">{rating.comment}</p>
          )}

          <a
            href={`/orders/${rating.order.id}`}
            className="mt-3 text-purple-400 hover:text-purple-300 text-xs flex items-center gap-1 transition-colors"
          >
            <span>View Order</span>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </a>
        </div>
      ))}
    </div>
  );
}
