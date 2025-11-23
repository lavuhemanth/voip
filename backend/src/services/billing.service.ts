import { tenantQuery } from '../lib/tenant-db.js';
import type { SubscriptionPlan } from '../models/organization.js';
import { logger } from '../config/logger.js';
import { createSubscription, createCustomerPortalSession, reportUsage } from './stripe.service.js';
import { getUsageItemId, syncUsageItems, type UsageMetric } from './subscription-items.service.js';

export const createTenantSubscription = async (tenantId: string, customerId: string, plan: SubscriptionPlan) => {
  const subscription = await createSubscription(customerId, plan, { organizationId: tenantId });

  await tenantQuery(
    tenantId,
    `
      INSERT INTO core.subscriptions (organization_id, stripe_customer_id, stripe_subscription_id, plan, status, current_period_start, current_period_end)
      VALUES ($1, $2, $3, $4, $5, to_timestamp($6), to_timestamp($7))
      ON CONFLICT (organization_id) DO UPDATE
        SET plan = excluded.plan,
            status = excluded.status,
            stripe_subscription_id = excluded.stripe_subscription_id,
            current_period_start = excluded.current_period_start,
            current_period_end = excluded.current_period_end
    `,
    [
      tenantId,
      customerId,
      subscription.id,
      plan,
      subscription.status,
      subscription.current_period_start,
      subscription.current_period_end
    ]
  );

  await syncUsageItems(tenantId, subscription);
  return subscription;
};

export const createBillingPortal = async (customerId: string, returnUrl: string) => {
  return createCustomerPortalSession(customerId, returnUrl);
};

export const getTenantSubscription = async (tenantId: string) => {
  const result = await tenantQuery(
    tenantId,
    `
      SELECT plan, status, current_period_start, current_period_end, cancel_at_period_end
      FROM core.subscriptions
      WHERE organization_id = $1
      LIMIT 1
    `,
    [tenantId]
  );
  return result.rows[0] ?? null;
};

export const getUsageSummary = async (tenantId: string) => {
  const result = await tenantQuery(
    tenantId,
    `
      SELECT metric, SUM(quantity)::bigint AS total
      FROM core.usage_counters
      WHERE organization_id = $1
        AND bucket_start >= now() - interval '30 days'
      GROUP BY metric
    `,
    [tenantId]
  );
  return result.rows;
};

export const trackUsage = async (tenantId: string, metric: UsageMetric, amount: number, subscriptionItemId?: string) => {
  const now = new Date();
  const bucketStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const bucketEnd = new Date(bucketStart);
  bucketEnd.setUTCDate(bucketStart.getUTCDate() + 1);
  const normalizedAmount = Math.max(0, Math.round(amount));

  await tenantQuery(
    tenantId,
    `
      SELECT core.touch_usage_counter($1, $2, $3, $4, $5)
    `,
    [tenantId, metric, bucketStart, bucketEnd, normalizedAmount]
  );

  const usageItemId = subscriptionItemId ?? (await getUsageItemId(tenantId, metric));
  if (!usageItemId) {
    logger.debug('No Stripe usage item configured for metric %s (tenant %s)', metric, tenantId);
    return;
  }

  await reportUsage(usageItemId, normalizedAmount);
};

