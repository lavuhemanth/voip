import { useState } from 'react';
import useSWR from 'swr';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';

const fetcher = (url: string, params: Record<string, string | undefined>) =>
  api
    .get(url, {
      params
    })
    .then((response) => response.data);

const CallLogsPage = () => {
  const [direction, setDirection] = useState<string | undefined>();
  const [status, setStatus] = useState<string | undefined>();

  const { data } = useSWR(['/tenant/call/logs', direction, status], ([url, dir, stat]) => fetcher(url, { direction: dir, status: stat }));

  return (
    <div className="space-y-6">
      <PageHeader title="Call Logs" description="Search inbound/outbound CDRs with recordings and ticket metadata." />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap gap-4">
          <select className="rounded-xl border border-slate-300 px-3 py-2 text-sm" value={direction ?? ''} onChange={(event) => setDirection(event.target.value || undefined)}>
            <option value="">All directions</option>
            <option value="inbound">Inbound</option>
            <option value="outbound">Outbound</option>
          </select>
          <select className="rounded-xl border border-slate-300 px-3 py-2 text-sm" value={status ?? ''} onChange={(event) => setStatus(event.target.value || undefined)}>
            <option value="">All statuses</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="no_answer">No Answer</option>
            <option value="in_progress">In Progress</option>
          </select>
        </div>
        <DataTable
          columns={[
            { header: 'From', key: 'from_number' },
            { header: 'To', key: 'to_number' },
            { header: 'Direction', key: 'direction' },
            {
              header: 'Duration',
              key: 'duration_seconds',
              render: (row: any) => `${row.duration_seconds ?? 0}s`
            },
            { header: 'Status', key: 'status' },
            {
              header: 'Started',
              key: 'created_at',
              render: (row: any) => dayjs(row.created_at).format('MMM D, HH:mm')
            }
          ]}
          data={data ?? []}
          emptyState="No call logs found for the selected filters."
        />
      </div>
    </div>
  );
};

export default CallLogsPage;


