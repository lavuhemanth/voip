import type { NextFunction, Request, Response } from 'express';
import { query } from '../config/database.js';
import { logger } from '../config/logger.js';

export const audit =
  (action: string, contextBuilder?: (req: Request) => Record<string, unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    res.on('finish', async () => {
      try {
        await query(
          `
            INSERT INTO core.audit_logs (id, action, user_id, organization_id, metadata)
            VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb)
          `,
          [
            action,
            req.user?.id ?? null,
            req.tenantId ?? req.user?.organizationId ?? null,
            JSON.stringify({
              statusCode: res.statusCode,
              path: req.path,
              method: req.method,
              ...contextBuilder?.(req)
            })
          ]
        );
      } catch (error) {
        logger.warn('Failed to persist audit log', { error });
      }
    });
    next();
  };

