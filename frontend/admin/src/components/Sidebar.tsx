import { Fragment } from 'react';
import { NavLink } from 'react-router-dom';
import { Squares2X2Icon, PhoneArrowDownLeftIcon, UserGroupIcon, ChartBarIcon, Cog6ToothIcon, CurrencyDollarIcon, SignalIcon, QueueListIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';

const navItems = [
  { label: 'Dashboard', to: '/', icon: Squares2X2Icon },
  { label: 'Phone Numbers', to: '/numbers', icon: PhoneArrowDownLeftIcon },
  { label: 'Billing', to: '/billing', icon: CurrencyDollarIcon },
  { label: 'Users & Extensions', to: '/users', icon: UserGroupIcon },
  { label: 'Call Logs', to: '/calls', icon: ChartBarIcon },
  { label: 'Live Monitoring', to: '/monitoring', icon: SignalIcon },
  { label: 'IVR Builder', to: '/ivr', icon: QueueListIcon },
  { label: 'Settings', to: '/settings', icon: Cog6ToothIcon }
];

const Sidebar = () => {
  return (
    <aside className="hidden w-64 flex-shrink-0 border-r border-slate-200 bg-white/90 lg:flex">
      <div className="flex h-full flex-col px-4 py-6">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">VoIP SaaS</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">Admin Portal</p>
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Fragment key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                      isActive ? 'bg-brand-50 text-brand-600' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                    )
                  }
                  end={item.to === '/'}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </NavLink>
              </Fragment>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl bg-slate-900/90 p-4 text-slate-100">
          <p className="text-sm font-medium">Need Help?</p>
          <p className="mt-1 text-xs text-slate-300">Open a support ticket and our NOC will assist you around the clock.</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;


