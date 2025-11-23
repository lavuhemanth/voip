import { useState } from 'react';
import useSWR from 'swr';
import api from '../services/api';
import PageHeader from '../components/PageHeader';

const fetcher = (url: string) => api.get(url).then((response) => response.data);

const IVRBuilderPage = () => {
  const { data: flows, mutate } = useSWR('/tenant/ivr', fetcher);
  const [selectedFlow, setSelectedFlow] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEditFlow = (flow: any) => {
    setSelectedFlow(flow);
    setError(null);
  };

  const handleCreateFlow = () => {
    setSelectedFlow({
      name: 'New IVR',
      entryNodeId: 'root',
      nodes: [
        {
          id: 'root',
          type: 'menu',
          prompt: 'Thank you for calling. Press 1 for sales, 2 for support.',
          options: {
            1: 'sales',
            2: 'support'
          }
        }
      ]
    });
    setError(null);
  };

  const handleSave = async () => {
    if (!selectedFlow) return;
    setSaving(true);
    setError(null);
    try {
      await api.post('/tenant/ivr', selectedFlow);
      await mutate();
      setSelectedFlow(null);
    } catch (err) {
      console.error(err);
      setError('Unable to save IVR definition. Verify valid JSON.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="IVR Builder" description="Design per-tenant IVR trees, menus, voicemail actions, and queue routes." actions={<button className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold" onClick={handleCreateFlow}>New IVR</button>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-500">Flows</h2>
          <ul className="mt-3 space-y-2">
            {(flows ?? []).map((flow: any) => (
              <li key={flow.id}>
                <button className="w-full rounded-xl border border-slate-200 px-3 py-2 text-left text-sm hover:border-brand-500" onClick={() => handleEditFlow(flow)}>
                  <p className="font-semibold text-slate-900">{flow.name}</p>
                  <p className="text-xs text-slate-500">{flow.nodes.length} nodes</p>
                </button>
              </li>
            ))}
            {!flows?.length && <p className="text-sm text-slate-500">No IVR flows defined.</p>}
          </ul>
        </div>
        <div className="lg:col-span-2">
          {selectedFlow ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <input className="text-lg font-semibold text-slate-900 focus:outline-none" value={selectedFlow.name} onChange={(event) => setSelectedFlow({ ...selectedFlow, name: event.target.value })} />
                <button className="text-sm text-slate-500" onClick={() => setSelectedFlow(null)}>
                  Close
                </button>
              </div>
              <label className="mt-4 block text-sm font-semibold text-slate-600">
                Entry Node
                <input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" value={selectedFlow.entryNodeId} onChange={(event) => setSelectedFlow({ ...selectedFlow, entryNodeId: event.target.value })} />
              </label>
              <label className="mt-4 block text-sm font-semibold text-slate-600">
                Nodes JSON
                <textarea
                  className="mt-1 h-48 w-full rounded-2xl border border-slate-300 px-3 py-2 font-mono text-xs"
                  value={JSON.stringify(selectedFlow.nodes, null, 2)}
                  onChange={(event) => {
                    try {
                      const parsed = JSON.parse(event.target.value);
                      setSelectedFlow({ ...selectedFlow, nodes: parsed });
                      setError(null);
                    } catch {
                      setError('Invalid JSON payload');
                    }
                  }}
                />
              </label>
              {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
              <button className="mt-4 rounded-2xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:bg-slate-400" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Flow'}
              </button>
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-200 p-6 text-sm text-slate-500">Select a flow to begin editing.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default IVRBuilderPage;

