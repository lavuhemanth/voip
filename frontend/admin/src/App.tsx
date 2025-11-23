import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/Login';
import DashboardPage from './pages/Dashboard';
import PhoneNumbersPage from './pages/PhoneNumbers';
import BillingPage from './pages/Billing';
import UsersPage from './pages/Users';
import CallLogsPage from './pages/CallLogs';
import LiveMonitoringPage from './pages/LiveMonitoring';
import IVRBuilderPage from './pages/IVRBuilder';
import SettingsPage from './pages/Settings';

const ProtectedLayout = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="text-sm text-slate-500">Booting admin portal...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar />
      <div className="flex min-h-screen flex-1 flex-col">
        <TopBar />
        <main className="flex-1 overflow-y-auto px-6 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="numbers" element={<PhoneNumbersPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="calls" element={<CallLogsPage />} />
          <Route path="monitoring" element={<LiveMonitoringPage />} />
          <Route path="ivr" element={<IVRBuilderPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);

export default App;


