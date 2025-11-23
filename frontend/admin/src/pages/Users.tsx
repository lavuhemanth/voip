import { useState } from 'react';
import useSWR from 'swr';
import api from '../services/api';
import PageHeader from '../components/PageHeader';

const fetcher = (url: string) => api.get(url).then((response) => response.data);

const UsersPage = () => {
  const { data: users } = useSWR('/tenant/users', fetcher);
  const { data: extensions, mutate } = useSWR('/tenant/extensions', fetcher);
  const [extension, setExtension] = useState('');
  const [ringTimeout, setRingTimeout] = useState(30);
  const [saving, setSaving] = useState(false);

  const handleCreateExtension = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post('/tenant/extensions/create', {
        extension,
        ringTimeout
      });
      setExtension('');
      await mutate();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Users & Extensions" description="Provision supervisors, agents, and softphone extensions." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Tenant Users</h2>
          <ul className="mt-4 space-y-3">
            {(users ?? []).map((user: any) => (
              <li key={user.id} className="rounded-xl border border-slate-100 p-3">
                <p className="text-sm font-semibold text-slate-900">{user.display_name ?? user.email}</p>
                <p className="text-xs uppercase tracking-wide text-slate-500">{user.role}</p>
              </li>
            ))}
            {!users?.length && <p className="text-sm text-slate-500">No users onboarded yet.</p>}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Extensions</h2>
          <ul className="mt-4 space-y-2">
            {extensions?.map((item: any) => (
              <li key={item.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2 text-sm">
                <span className="font-semibold text-slate-900">{item.extension}</span>
                <span className="text-slate-500">{item.user_id ?? 'Unassigned'}</span>
              </li>
            ))}
            {!extensions?.length && <p className="text-sm text-slate-500">No extensions have been created.</p>}
          </ul>
          <form className="mt-5 space-y-3" onSubmit={handleCreateExtension}>
            <input className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="Extension (e.g. 1001)" value={extension} onChange={(event) => setExtension(event.target.value)} required />
            <input
              type="number"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              placeholder="Ring timeout"
              min={5}
              max={120}
              value={ringTimeout}
              onChange={(event) => setRingTimeout(Number(event.target.value))}
            />
            <button type="submit" className="w-full rounded-2xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:bg-slate-400" disabled={saving}>
              {saving ? 'Saving...' : 'Create Extension'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UsersPage;


