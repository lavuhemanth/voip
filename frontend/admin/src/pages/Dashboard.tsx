import useSWR from 'swr';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';

const fetcher = (url: string) => api.get(url).then((response) => response.data);

const DashboardPage = () => {
  const { data: analytics } = useSWR('/tenant/analytics/dashboard', fetcher);
  const { data: usage } = useSWR('/tenant/billing/usage', fetcher);

  const volumeSeries = analytics?.volume ?? [];
  const userPerformance = analytics?.userPerformance ?? [];

  const usageMap = usage?.reduce(
    (acc: Record<string, number>, entry: { metric: string; total: string }) => ({
      ...acc,
      [entry.metric]: Number(entry.total)
    }),
    {}
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Command Center" description="Monitor usage, workforce performance, and service health in real time." />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Call Volume (14d)" value={volumeSeries.reduce((total: number, entry: { total_calls: number }) => total + entry.total_calls, 0)} />
        <StatCard label="Missed Calls" value={analytics?.missed ?? 0} trend="down" delta="-6% vs last week" />
        <StatCard label="Outbound Minutes" value={`${usageMap?.outbound_minutes ?? 0} min`} />
        <StatCard label="SMS Messages" value={usageMap?.sms_messages ?? 0} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Call Volume</h2>
            <p className="text-sm text-slate-500">Rolling 14 days</p>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volumeSeries}>
                <defs>
                  <linearGradient id="colorVolume" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="5%" stopColor="#2f6fed" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2f6fed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <Tooltip />
                <Area dataKey="total_calls" stroke="#2f6fed" fillOpacity={1} fill="url(#colorVolume)" type="monotone" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Agent Performance</h2>
            <p className="text-sm text-slate-500">Top 10 agents</p>
          </div>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={userPerformance}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="display_name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip />
                <Bar dataKey="total" fill="#1f4fb1" radius={4} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;


