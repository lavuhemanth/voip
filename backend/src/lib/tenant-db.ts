import type { QueryResult } from 'pg';
import { getPool } from '../config/database.js';

export const runAsTenant = async <T>(tenantId: string, callback: (client: TenantClient) => Promise<T>): Promise<T> => {
  const client = await getPool().connect();
  try {
    await client.query('SELECT core.set_tenant_context($1)', [tenantId]);
    const result = await callback(client);
    await client.query('RESET app.current_org');
    return result;
  } finally {
    client.release();
  }
};

export const tenantQuery = async <T = unknown>(tenantId: string, text: string, params: unknown[] = []): Promise<QueryResult<T>> => {
  return runAsTenant(tenantId, (client) => client.query<T>(text, params));
};

export type TenantClient = {
  query<T = unknown>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
};

