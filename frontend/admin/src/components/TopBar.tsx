import { useAuth } from '../context/AuthContext';
import { Bars3Icon } from '@heroicons/react/24/outline';

interface TopBarProps {
  onToggleSidebar?: () => void;
}

const TopBar = ({ onToggleSidebar }: TopBarProps) => {
  const { user, tenantSlug, logout } = useAuth();

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/70 px-6 py-4 backdrop-blur">
      <div className="flex items-center gap-3">
        <button className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden" onClick={onToggleSidebar}>
          <Bars3Icon className="h-5 w-5" />
        </button>
        <div>
          <p className="text-sm font-semibold text-slate-900">Tenant: {tenantSlug ?? 'Unknown'}</p>
          <p className="text-xs text-slate-500">Multi-tenant VoIP Control Plane</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right text-sm">
          <p className="font-semibold text-slate-900">{user?.displayName ?? user?.email}</p>
          <p className="text-xs uppercase tracking-wide text-slate-500">{user?.role?.replace('_', ' ')}</p>
        </div>
        <button className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm" onClick={logout}>
          Sign out
        </button>
      </div>
    </header>
  );
};

export default TopBar;


