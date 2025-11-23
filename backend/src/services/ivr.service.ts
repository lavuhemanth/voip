import { tenantQuery } from '../lib/tenant-db.js';
import type { IvrFlow } from '../models/ivr-flow.js';

export const listIvrFlows = async (tenantId: string) => {
  const result = await tenantQuery<IvrFlow>(
    tenantId,
    `
      SELECT *
      FROM core.ivr_flows
      ORDER BY created_at DESC
    `
  );
  return result.rows;
};

export const upsertIvrFlow = async (tenantId: string, payload: Omit<IvrFlow, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
  const result = await tenantQuery<IvrFlow>(
    tenantId,
    `
      INSERT INTO core.ivr_flows (id, organization_id, name, entry_node_id, nodes)
      VALUES (COALESCE($1, gen_random_uuid()), $2, $3, $4, $5::jsonb)
      ON CONFLICT (id) DO UPDATE
        SET name = excluded.name,
            entry_node_id = excluded.entry_node_id,
            nodes = excluded.nodes,
            updated_at = now()
      RETURNING *
    `,
    [payload.id ?? null, tenantId, payload.name, payload.entryNodeId, JSON.stringify(payload.nodes)]
  );
  return result.rows[0];
};

