import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import api, { configureAuthContext } from '../services/api';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  organizationId?: string;
  displayName?: string;
}

interface LoginPayload {
  tenantSlug: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  tenantSlug: string | null;
  loading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const USER_STORAGE_KEY = 'voip_admin_user';
const TOKEN_STORAGE_KEY = 'voip_admin_token';
const TENANT_STORAGE_KEY = 'voip_admin_tenant';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  });
  const [tenantSlug, setTenantSlug] = useState<string | null>(() => localStorage.getItem(TENANT_STORAGE_KEY));
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    configureAuthContext(token, tenantSlug);
    setLoading(false);
  }, [tenantSlug, token]);

  const login = useCallback(async ({ tenantSlug: slug, email, password }: LoginPayload) => {
    const response = await api.post(
      '/auth/login',
      { email, password },
      {
        headers: {
          'x-tenant-slug': slug
        }
      }
    );

    const { accessToken, user: loggedInUser } = response.data;
    configureAuthContext(accessToken, slug);
    setToken(accessToken);
    setTenantSlug(slug);
    setUser(loggedInUser);

    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(TENANT_STORAGE_KEY, slug);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedInUser));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    setTenantSlug(null);
    configureAuthContext(null, null);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(TENANT_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  }, []);

  const value = useMemo<AuthContextValue>(() => ({ user, tenantSlug, loading, login, logout }), [login, logout, loading, tenantSlug, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};


