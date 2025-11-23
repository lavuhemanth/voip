interface StatCardProps {
  label: string;
  value: string | number;
  delta?: string;
  trend?: 'up' | 'down';
}

const StatCard = ({ label, value, delta, trend }: StatCardProps) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
      {delta && (
        <p className={`mt-1 text-sm font-medium ${trend === 'down' ? 'text-rose-600' : 'text-emerald-600'}`}>
          {trend === 'down' ? '▼' : '▲'} {delta}
        </p>
      )}
    </div>
  );
};

export default StatCard;


