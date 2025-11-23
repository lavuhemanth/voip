import { useState } from 'react';
import PageHeader from '../components/PageHeader';

const SettingsPage = () => {
  const [domain, setDomain] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    // For brevity we only persist these when backend endpoints are available.
    alert('Settings would be saved to the tenant profile via future API.');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Tenant Settings" description="Configure branded domains, webhook targets, and SLA contacts." />
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-slate-600">
            Custom Domain
            <input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="voip.acme.com" />
          </label>
          <label className="block text-sm font-semibold text-slate-600">
            Webhook Target
            <input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" value={webhookUrl} onChange={(event) => setWebhookUrl(event.target.value)} placeholder="https://ops.acme.com/voip" />
          </label>
          <button type="submit" className="rounded-2xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm">
            Save Settings
          </button>
        </form>
      </div>
    </div>
  );
};

export default SettingsPage;


