import { useState } from 'react';
import useSWR from 'swr';
import api from '../services/api';
import PageHeader from '../components/PageHeader';

const fetcher = (url: string) => api.get(url).then((response) => response.data);

const planOptions = [
  { value: 'basic', label: 'Basic · 1 number' },
  { value: 'business', label: 'Business · 10 numbers' },
  { value: 'enterprise', label: 'Enterprise · Unlimited' }
];

const BillingPage = () => {
  const { data: subscription, mutate } = useSWR('/tenant/billing/subscription', fetcher);
  const { data: usage } = useSWR('/tenant/billing/usage', fetcher);
  const [customerId, setCustomerId] = useState('');
  const [plan, setPlan] = useState('basic');
  const [loading, setLoading] = useState(false);

  const handleCreateSubscription = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      await api.post('/tenant/billing/create-subscription', { customerId, plan });
      await mutate();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Billing & Subscription" description="Control subscription tiers, usage-based billing, and Stripe integrations." />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Current Plan</h2>
          {subscription ? (
            <ul className="mt-4 space-y-2 text-sm text-slate-600">
              <li>
                <span className="font-semibold text-slate-900">Plan:</span> {subscription.plan}
              </li>
              <li>
                <span className="font-semibold text-slate-900">Status:</span> {subscription.status}
              </li>
              <li>
                <span className="font-semibold text-slate-900">Current Period:</span> {new Date(subscription.current_period_start).toLocaleDateString()} →{' '}
                {new Date(subscription.current_period_end).toLocaleDateString()}
              </li>
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-500">No active subscription. Provision a Stripe customer to enable billing.</p>
          )}
        </div>
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6">
          <h2 className="text-lg font-semibold text-slate-900">Provision Subscription</h2>
          <p className="text-sm text-slate-500">Paste the Stripe customer ID and select the SaaS plan.</p>
          <form className="mt-4 space-y-3" onSubmit={handleCreateSubscription}>
            <input className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="cus_123" value={customerId} onChange={(event) => setCustomerId(event.target.value)} required />
            <select className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" value={plan} onChange={(event) => setPlan(event.target.value)}>
              {planOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button type="submit" className="w-full rounded-2xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:bg-slate-400" disabled={loading}>
              {loading ? 'Provisioning...' : 'Create Subscription'}
            </button>
          </form>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Usage Summary (30d)</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {['outbound_minutes', 'inbound_minutes', 'recording_storage_mb', 'sms_messages'].map((metric) => (
            <div key={metric} className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm">
              <p className="font-semibold text-slate-900">{metric.replace(/_/g, ' ')}</p>
              <p className="mt-1 text-2xl font-bold text-brand-600">{usage?.find((entry: any) => entry.metric === metric)?.total ?? 0}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BillingPage;


