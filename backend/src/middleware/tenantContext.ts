import type { NextFunction, Request, Response } from 'express';
import NodeCache from 'node-cache';
import { query } from '../config/database.js';
import { logger } from '../config/logger.js';

const tenantCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

const TENANT_HEADER = 'x-tenant-slug';

const findTenant = async (identifier: string) => {
  const cacheKey = identifier.toLowerCase();
  const cached = tenantCache.get<{ id: string; slug: string }>(cacheKey);
  if (cached) {
    return cached;
  }

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier);

  const result = await query<{ id: string; slug: string }>(
    `
      SELECT id, slug
      FROM core.organizations
      WHERE ($1::uuid IS NOT NULL AND id = $1::uuid)
         OR slug = $2
         OR domain = $2
      LIMIT 1
    `,
    [isUuid ? identifier : null, identifier.toLowerCase()]
  );

  const tenant = result.rows[0];
  if (tenant) {
    tenantCache.set(cacheKey, tenant);
  }
  return tenant;
};

const extractTenantSlug = (req: Request): string | null => {
  const fromHeader = req.header(TENANT_HEADER);
  if (fromHeader) {
    return fromHeader.toLowerCase();
  }

  const bodySlug =
    typeof req.body === 'object' && req.body !== null ? ((req.body.tenantSlug as string | undefined) ?? (req.body.tenant as string | undefined)) : undefined;
  if (bodySlug) {
    return bodySlug.toLowerCase();
  }

  const querySlug = (req.query.tenantSlug as string | undefined) ?? (req.query.tenant as string | undefined);
  if (querySlug) {
    return querySlug.toLowerCase();
  }

  const queryTenantId = req.query.tenantId as string | undefined;
  if (queryTenantId) {
    return queryTenantId;
  }

  const host = req.hostname;
  if (!host) {
    return null;
  }

  const [subdomain] = host.split('.');
  if (subdomain && !['app', 'www'].includes(subdomain)) {
    return subdomain.toLowerCase();
  }

  const pathTenant = req.originalUrl.split('/')[1];
  if (
    pathTenant &&
    !['auth', 'admin', 'tenant', 'health', 'docs'].includes(pathTenant.toLowerCase())
  ) {
    return pathTenant.toLowerCase();
  }

  return null;
};

export const tenantContext = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = extractTenantSlug(req);

    if (!slug) {
      return res.status(400).json({ message: 'Tenant context missing' });
    }

    const tenant = await findTenant(slug);
    if (!tenant) {
      return res.status(404).json({ message: 'Tenant not found' });
    }

    req.tenantId = tenant.id;
    req.tenantSlug = tenant.slug;
    return next();
  } catch (error) {
    logger.error('Tenant context resolution failed', { error });
    return res.status(500).json({ message: 'Unable to resolve tenant context' });
  }
};

