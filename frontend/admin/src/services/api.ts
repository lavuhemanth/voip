import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080',
  timeout: 12000
});

let authToken: string | null = null;
let tenantSlug: string | null = null;

export const configureAuthContext = (token?: string | null, slug?: string | null) => {
  authToken = token ?? null;
  tenantSlug = slug ?? null;
};

api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers = {
      ...config.headers,
      Authorization: `Bearer ${authToken}`
    };
  }
  if (tenantSlug) {
    config.headers = {
      ...config.headers,
      'x-tenant-slug': tenantSlug
    };
  }
  return config;
});

export default api;


