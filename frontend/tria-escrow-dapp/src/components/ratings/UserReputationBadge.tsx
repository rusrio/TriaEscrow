"use client";

type Props = {
  score: number;
  totalRatings: number;
  size?: "sm" | "md" | "lg";
  showCount?: boolean;
};

export default function UserReputationBadge({ 
  score, 
  totalRatings, 
  size = "md",
  showCount = true 
}: Props) {
  const sizeClasses = {
    sm: "text-xs gap-1",
    md: "text-sm gap-1.5",
    lg: "text-base gap-2",
  };

  const starSize = {
    sm: "w-3 h-3",
    md: "w-4 h-4",
    lg: "w-5 h-5",
  };

  const getColor = () => {
    if (score >= 4.5) return "text-green-400";
    if (score >= 4.0) return "text-blue-400";
    if (score >= 3.5) return "text-yellow-400";
    if (score >= 3.0) return "text-orange-400";
    return "text-red-400";
  };

  if (totalRatings === 0) {
    return (
      <span className="text-gray-500 text-xs">No ratings yet</span>
    );
  }

  return (
    <div className={`flex items-center ${sizeClasses[size]}`}>
      <svg 
        className={`${starSize[size]} ${getColor()} fill-current`} 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
        />
      </svg>
      <span className={`font-semibold ${getColor()}`}>
        {score.toFixed(1)}
      </span>
      {showCount && (
        <span className="text-gray-400">
          ({totalRatings})
        </span>
      )}
    </div>
  );
}
