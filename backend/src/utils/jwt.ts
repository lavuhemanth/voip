import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { Role } from '../models/user.js';

interface TokenPayload {
  sub: string;
  org?: string | null;
  role: Role;
  email: string;
}

export const signAccessToken = (payload: TokenPayload) =>
  jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });

export const signRefreshToken = (payload: TokenPayload) =>
  jwt.sign(payload, env.REFRESH_TOKEN_SECRET, { expiresIn: env.REFRESH_TOKEN_EXPIRES_IN });

