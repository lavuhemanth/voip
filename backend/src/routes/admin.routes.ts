import { Router } from 'express';
import { z } from 'zod';
import { authorize, authenticate } from '../middleware/auth.js';
import { audit } from '../middleware/audit.js';
import { provisionTenantBySuperAdmin, listTenants, getTenantUsageSummary } from '../services/tenant.service.js';

const router = Router();

router.use(authenticate, authorize('super_admin'));

const createTenantSchema = z.object({
  organizationName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  plan: z.enum(['basic', 'business', 'enterprise']),
  domain: z.string().optional()
});

router.post('/tenant/create', audit('admin.tenant.create'), async (req, res) => {
  const payload = createTenantSchema.parse(req.body);
  const result = await provisionTenantBySuperAdmin(payload);
  res.status(201).json(result);
});

router.get('/tenants', async (_req, res) => {
  const tenants = await listTenants();
  res.json(tenants);
});

router.get('/tenants/:id/usage', async (req, res) => {
  const usage = await getTenantUsageSummary(req.params.id);
  res.json(usage);
});

export default router;

