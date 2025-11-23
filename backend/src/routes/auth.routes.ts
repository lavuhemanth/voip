import { Router } from 'express';
import { z } from 'zod';
import { registerTenant } from '../services/tenant.service.js';
import { authenticateUser } from '../services/user.service.js';
import { signAccessToken, signRefreshToken } from '../utils/jwt.js';

const router = Router();

const registerSchema = z.object({
  organizationName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  plan: z.enum(['basic', 'business', 'enterprise'])
});

router.post('/register-tenant', async (req, res) => {
  const payload = registerSchema.parse(req.body);
  const result = await registerTenant(payload);

  res.status(201).json({
    organization: { id: result.organization.id, slug: result.organization.slug },
    adminUser: result.adminUser
  });
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

router.post('/login', async (req, res) => {
  const payload = loginSchema.parse(req.body);
  const result = await authenticateUser(payload.email, payload.password);

  if (!result) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const tokenPayload = {
    sub: result.user.id,
    org: result.organizationId,
    role: result.user.role,
    email: result.user.email
  };

  res.json({
    accessToken: signAccessToken(tokenPayload),
    refreshToken: signRefreshToken(tokenPayload),
    user: result.user
  });
});

export default router;

