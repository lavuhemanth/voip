import type Stripe from 'stripe';
import { query } from '../config/database.js';
import { logger } from '../config/logger.js';
import { resolvePlanFromPriceId } from './stripe.service.js';
import { syncUsageItems } from './subscription-items.service.js';

const toStripeId = (customer: string | Stripe.Customer | Stripe.DeletedCustomer | null): string | null => {
  if (!customer) {
    return null;
  }
  if (typeof customer === 'string') {
    return customer;
  }
  return customer.id;
};

const lookupOrganizationId = async (subscriptionId: string, customerId: string | null): Promise<string | undefined> => {
  const result = await query<{ organization_id: string }>(
    `
      SELECT organization_id
      FROM core.subscriptions
      WHERE stripe_subscription_id = $1
         OR stripe_customer_id = $2
      LIMIT 1
    `,
    [subscriptionId, customerId]
  );
  return result.rows[0]?.organization_id;
};

const syncSubscriptionRecord = async (subscription: Stripe.Subscription) => {
  const customerId = toStripeId(subscription.customer);
  const organizationId = subscription.metadata?.organizationId ?? (await lookupOrganizationId(subscription.id, customerId));
  const priceId = subscription.items.data[0]?.price?.id;
  const plan = priceId ? resolvePlanFromPriceId(priceId) ?? 'basic' : 'basic';
  const cancelAtPeriodEnd = subscription.cancel_at_period_end ?? false;

  if (!organizationId) {
    await query(
      `
        UPDATE core.subscriptions
        SET status = $2,
            current_period_start = to_timestamp($3),
            current_period_end = to_timestamp($4),
            cancel_at_period_end = $5
        WHERE stripe_subscription_id = $1
      `,
      [subscription.id, subscription.status, subscription.current_period_start, subscription.current_period_end, cancelAtPeriodEnd]
    );
    return;
  }

  await query(
    `
      INSERT INTO core.subscriptions (organization_id, stripe_customer_id, stripe_subscription_id, plan, status, current_period_start, current_period_end, cancel_at_period_end)
      VALUES ($1, $2, $3, $4, $5, to_timestamp($6), to_timestamp($7), $8)
      ON CONFLICT (organization_id) DO UPDATE
        SET plan = excluded.plan,
            status = excluded.status,
            stripe_subscription_id = excluded.stripe_subscription_id,
            current_period_start = excluded.current_period_start,
            current_period_end = excluded.current_period_end,
            cancel_at_period_end = excluded.cancel_at_period_end
    `,
    [organizationId, customerId, subscription.id, plan, subscription.status, subscription.current_period_start, subscription.current_period_end, cancelAtPeriodEnd]
  );
  await syncUsageItems(organizationId, subscription);
};

const markSubscriptionStatus = async (subscriptionId: string | null, status: string) => {
  if (!subscriptionId) return;
  await query(
    `
      UPDATE core.subscriptions
      SET status = $2
      WHERE stripe_subscription_id = $1
    `,
    [subscriptionId, status]
  );
};

export const handleStripeEvent = async (event: Stripe.Event) => {
  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await syncSubscriptionRecord(event.data.object as Stripe.Subscription);
      break;
    case 'invoice.payment_failed':
      await markSubscriptionStatus((event.data.object as Stripe.Invoice).subscription as string, 'past_due');
      break;
    case 'invoice.payment_succeeded':
      await markSubscriptionStatus((event.data.object as Stripe.Invoice).subscription as string, 'active');
      break;
    default:
      logger.debug('Unhandled Stripe event type %s', event.type);
  }
};


