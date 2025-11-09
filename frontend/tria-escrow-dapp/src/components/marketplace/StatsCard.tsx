type Props = {
  title: string;
  value: string | number;
  subtitle?: string;
  gradient: 'primary' | 'secondary' | 'accent';
};

const gradients = {
  primary: 'from-purple-500 to-indigo-600',
  secondary: 'from-pink-500 to-rose-600',
  accent: 'from-cyan-500 to-blue-600',
};

export default function StatsCard({ title, value, subtitle, gradient }: Props) {
  return (
    <div className="glass-card rounded-xl p-6 relative overflow-hidden group">
      <div className={`absolute inset-0 bg-gradient-to-br ${gradients[gradient]} opacity-10 group-hover:opacity-20 transition-opacity`}></div>
      
      <div className="relative z-10">
        <p className="text-sm text-zinc-400 mb-2">{title}</p>
        <p className="text-3xl font-bold text-white mb-1">{value}</p>
        {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
      </div>
    </div>
  );
}
