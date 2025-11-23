export type Role = 'super_admin' | 'tenant_admin' | 'supervisor' | 'agent';

export interface User {
  id: string;
  organizationId: string | null;
  email: string;
  passwordHash: string;
  displayName: string;
  extension?: string;
  role: Role;
  status: 'active' | 'invited' | 'disabled';
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

