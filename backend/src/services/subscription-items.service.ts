import type Stripe from 'stripe';
import { env } from '../config/env.js';
import { tenantQuery } from '../lib/tenant-db.js';

export const usagePriceMap = {
  outbound_minutes: env.STRIPE_PRICE_USAGE_OUTBOUND,
  inbound_minutes: env.STRIPE_PRICE_USAGE_INBOUND,
  recording_storage_mb: env.STRIPE_PRICE_USAGE_RECORDING,
  sms_messages: env.STRIPE_PRICE_USAGE_SMS
} as const;

export type UsageMetric = keyof typeof usagePriceMap;

const metricByPriceId = Object.entries(usagePriceMap).reduce<Record<string, UsageMetric>>((acc, [metric, priceId]) => {
  if (priceId) {
    acc[priceId] = metric as UsageMetric;
  }
  return acc;
}, {});

export const syncUsageItems = async (tenantId: string, subscription: Stripe.Subscription) => {
  const tasks = subscription.items.data
    .map((item) => {
      const priceId = item.price?.id;
      if (!priceId) {
        return null;
      }
      const metric = metricByPriceId[priceId];
      if (!metric) {
        return null;
      }

      return tenantQuery(
        tenantId,
        `
          INSERT INTO core.subscription_usage_items (organization_id, metric, stripe_subscription_item_id)
          VALUES ($1, $2, $3)
          ON CONFLICT (organization_id, metric) DO UPDATE
            SET stripe_subscription_item_id = excluded.stripe_subscription_item_id
        `,
        [tenantId, metric, item.id]
      );
    })
    .filter(Boolean) as Promise<unknown>[];

  await Promise.all(tasks);
};

export const getUsageItemId = async (tenantId: string, metric: UsageMetric) => {
  if (!usagePriceMap[metric]) {
    return null;
  }

  const result = await tenantQuery<{ stripe_subscription_item_id: string }>(
    tenantId,
    `
      SELECT stripe_subscription_item_id
      FROM core.subscription_usage_items
      WHERE organization_id = $1 AND metric = $2
      LIMIT 1
    `,
    [tenantId, metric]
  );
  return result.rows[0]?.stripe_subscription_item_id ?? null;
};


