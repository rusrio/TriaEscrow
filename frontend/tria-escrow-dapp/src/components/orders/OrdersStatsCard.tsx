"use client";

type Props = {
  title: string;
  count: number;
  icon: React.ReactNode;
  color: "purple" | "blue" | "green" | "amber" | "red";
  loading?: boolean;
};

const colorClasses = {
  purple: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  blue: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  green: "bg-green-500/10 text-green-400 border-green-500/20",
  amber: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  red: "bg-red-500/10 text-red-400 border-red-500/20",
};

export default function OrdersStatsCard({ title, count, icon, color, loading }: Props) {
  if (loading) {
    return (
      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 animate-pulse">
        <div className="h-12 w-12 bg-white/10 rounded-xl mb-4"></div>
        <div className="h-4 bg-white/10 rounded w-20 mb-2"></div>
        <div className="h-8 bg-white/10 rounded w-12"></div>
      </div>
    );
  }

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/[0.07] transition-all group">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 border ${colorClasses[color]} group-hover:scale-110 transition-transform`}>
        {icon}
      </div>
      <p className="text-gray-400 text-sm mb-1">{title}</p>
      <p className="text-3xl font-bold text-white">{count}</p>
    </div>
  );
}
