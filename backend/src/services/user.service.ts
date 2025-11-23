import { tenantQuery } from '../lib/tenant-db.js';
import type { Role, User } from '../models/user.js';
import { comparePassword } from '../utils/password.js';
import { query } from '../config/database.js';

export interface LoginResult {
  user: Pick<User, 'id' | 'organizationId' | 'role' | 'email' | 'displayName'>;
  organizationId?: string;
}

export const authenticateUser = async (email: string, password: string): Promise<LoginResult | null> => {
  const result = await query<{ id: string; organization_id: string | null; password_hash: string; role: Role; email: string; display_name: string }>(
    `
      SELECT id, organization_id, password_hash, role, email, display_name
      FROM core.users
      WHERE email = $1
    `,
    [email.toLowerCase()]
  );

  const user = result.rows[0];
  if (!user) {
    return null;
  }

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    return null;
  }

  return {
    user: {
      id: user.id,
      organizationId: user.organization_id,
      role: user.role,
      email: user.email,
      displayName: user.display_name,
      passwordHash: ''
    },
    organizationId: user.organization_id ?? undefined
  };
};

export const listTenantUsers = async (tenantId: string) => {
  const result = await tenantQuery<User>(
    tenantId,
    `
      SELECT *
      FROM core.users
      WHERE organization_id = $1
    `,
    [tenantId]
  );
  return result.rows;
};

