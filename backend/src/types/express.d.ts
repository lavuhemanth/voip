import type { Role } from '../models/user.js';

declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
      tenantSlug?: string;
      user?: {
        id: string;
        organizationId: string;
        role: Role;
        email: string;
      };
      requestId?: string;
      rawBody?: Buffer;
    }
  }
}

export {};

