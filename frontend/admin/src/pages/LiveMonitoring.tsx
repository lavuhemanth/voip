import useSWR from 'swr';
import api from '../services/api';
import PageHeader from '../components/PageHeader';

const fetcher = (url: string) => api.get(url, { params: { status: 'in_progress' } }).then((response) => response.data);

const LiveMonitoringPage = () => {
  const { data } = useSWR('/tenant/call/logs', fetcher, { refreshInterval: 5000 });

  return (
    <div className="space-y-6">
      <PageHeader title="Live Call Monitoring" description="Watch active queues, supervisors, and ring groups in real-time." />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(data ?? []).map((call: any) => (
          <div key={call.id} className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Active</p>
            <p className="mt-2 text-lg font-semibold text-slate-900">
              {call.from_number} → {call.to_number}
            </p>
            <p className="text-sm text-slate-600">Duration: {call.duration_seconds ?? 0}s</p>
            <p className="text-xs text-slate-500">User: {call.user_id ?? 'Queue'}</p>
          </div>
        ))}
        {!data?.length && <p className="rounded-xl border border-dashed border-slate-200 p-6 text-sm text-slate-500">No calls are live at the moment.</p>}
      </div>
    </div>
  );
};

export default LiveMonitoringPage;


