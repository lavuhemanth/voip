import { useState } from 'react';
import useSWR from 'swr';
import api from '../services/api';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';

const fetcher = (url: string) => api.get(url).then((response) => response.data);

interface MarketplaceNumber {
  sid: string;
  phoneNumber: string;
  friendlyName?: string;
  locality?: string;
  region?: string;
  currency: string;
  monthlyPrice: number;
  capabilities: string[];
}

const PhoneNumbersPage = () => {
  const { data: numbers, mutate } = useSWR('/tenant/phone-numbers', fetcher);
  const [marketplace, setMarketplace] = useState<MarketplaceNumber[]>([]);
  const [searching, setSearching] = useState(false);
  const [country, setCountry] = useState('US');
  const [contains, setContains] = useState('');

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    setSearching(true);
    try {
      const response = await api.get('/tenant/phone-numbers/marketplace', {
        params: {
          country,
          contains: contains || undefined,
          limit: 10,
          capabilities: 'voice'
        }
      });
      setMarketplace(response.data);
    } finally {
      setSearching(false);
    }
  };

  const handlePurchase = async (number: MarketplaceNumber) => {
    await api.post('/tenant/phone-numbers/purchase', {
      phoneNumber: number.phoneNumber,
      country,
      pricePerMonth: number.monthlyPrice,
      friendlyName: number.friendlyName
    });
    await mutate();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Phone Number Marketplace" description="Search, purchase, and assign DIDs across every tenant location." />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <form className="grid gap-4 md:grid-cols-3" onSubmit={handleSearch}>
          <label className="text-sm font-medium text-slate-600">
            Country (ISO)
            <input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" value={country} onChange={(event) => setCountry(event.target.value.toUpperCase())} required />
          </label>
          <label className="text-sm font-medium text-slate-600">
            Contains digits
            <input className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" value={contains} onChange={(event) => setContains(event.target.value)} placeholder="415 or sales" />
          </label>
          <div className="flex items-end">
            <button type="submit" className="w-full rounded-2xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:bg-slate-400" disabled={searching}>
              {searching ? 'Searching...' : 'Search Numbers'}
            </button>
          </div>
        </form>

        {marketplace.length > 0 && (
          <div className="mt-6 space-y-3">
            {marketplace.map((number) => (
              <div key={number.sid} className="flex flex-wrap items-center justify-between rounded-2xl border border-slate-200 px-4 py-3">
                <div>
                  <p className="text-lg font-semibold text-slate-900">{number.phoneNumber}</p>
                  <p className="text-sm text-slate-500">
                    {number.locality ?? 'Any'}, {number.region ?? 'N/A'} · {number.capabilities.join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {number.currency} {number.monthlyPrice}/mo
                  </p>
                  <button className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-brand-500 hover:text-brand-600" onClick={() => handlePurchase(number)}>
                    Purchase
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Owned Numbers</h2>
        <p className="text-sm text-slate-500">Assign numbers to users or IVR flows.</p>
        <div className="mt-4">
          <DataTable
            columns={[
              { header: 'E.164', key: 'e164_number' },
              { header: 'Region', key: 'region' },
              {
                header: 'Assigned User',
                key: 'user_id',
                render: (row: any) => row.user_id ?? 'Unassigned'
              },
              {
                header: 'Extension',
                key: 'assigned_extension'
              }
            ]}
            data={numbers ?? []}
            emptyState="No numbers have been purchased for this tenant."
          />
        </div>
      </div>
    </div>
  );
};

export default PhoneNumbersPage;


