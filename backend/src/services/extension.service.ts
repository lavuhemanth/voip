import { tenantQuery } from '../lib/tenant-db.js';

export interface CreateExtensionPayload {
  tenantId: string;
  userId?: string;
  extension: string;
  ringTimeout?: number;
  allowExternal?: boolean;
}

export const createExtension = async ({ tenantId, userId, extension, ringTimeout = 30, allowExternal = true }: CreateExtensionPayload) => {
  await tenantQuery(
    tenantId,
    `
      INSERT INTO core.extensions (organization_id, user_id, extension, ring_timeout, allow_external)
      VALUES ($1, $2, $3, $4, $5)
    `,
    [tenantId, userId ?? null, extension, ringTimeout, allowExternal]
  );
};

export const listExtensions = async (tenantId: string) => {
  const result = await tenantQuery(
    tenantId,
    `
      SELECT *
      FROM core.extensions
      ORDER BY extension::int
    `
  );
  return result.rows;
};

