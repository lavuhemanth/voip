import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/database.js';
import { logger } from '../config/logger.js';
import type { Role } from '../models/user.js';

interface TokenPayload {
  sub: string;
  org?: string | null;
  role: Role;
  email: string;
  exp: number;
  iat: number;
}

interface AuthUser {
  id: string;
  organizationId: string | null;
  role: Role;
  email: string;
  status: 'active' | 'invited' | 'disabled';
}

const fetchUser = async (userId: string) => {
  const result = await query<AuthUser>(
    `
      SELECT id, organization_id AS "organizationId", role, email, status
      FROM core.users
      WHERE id = $1
    `,
    [userId]
  );
  return result.rows[0];
};

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.header('authorization');
    if (!authHeader) {
      return res.status(401).json({ message: 'Missing authorization header' });
    }

    const token = authHeader.replace('Bearer ', '');
    const payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload;

    const user = await fetchUser(payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ message: 'User is not active' });
    }

    if (user.organizationId && req.tenantId && user.organizationId !== req.tenantId) {
      return res.status(403).json({ message: 'Cross-tenant access denied' });
    }

    req.user = {
      id: user.id,
      organizationId: user.organizationId ?? '',
      role: user.role,
      email: user.email
    };

    return next();
  } catch (error) {
    logger.warn('Authorization failed', { error });
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

export const authorize =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    return next();
  };

