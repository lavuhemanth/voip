import Stripe from 'stripe';
import { env } from '../config/env.js';
import type { SubscriptionPlan } from '../models/organization.js';

const stripe = new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' });

const planToPriceId: Record<SubscriptionPlan, string> = {
  basic: env.STRIPE_PRICE_BASIC,
  business: env.STRIPE_PRICE_BUSINESS,
  enterprise: env.STRIPE_PRICE_ENTERPRISE
};

const usagePriceIds = [
  env.STRIPE_PRICE_USAGE_OUTBOUND,
  env.STRIPE_PRICE_USAGE_INBOUND,
  env.STRIPE_PRICE_USAGE_RECORDING,
  env.STRIPE_PRICE_USAGE_SMS
].filter((priceId): priceId is string => Boolean(priceId));

const priceIdToPlan = Object.entries(planToPriceId).reduce<Record<string, SubscriptionPlan>>((acc, [plan, priceId]) => {
  acc[priceId] = plan as SubscriptionPlan;
  return acc;
}, {});

export const resolvePlanFromPriceId = (priceId: string): SubscriptionPlan | undefined => priceIdToPlan[priceId];

export const createCustomer = async (email: string, metadata: Record<string, string>) => {
  return stripe.customers.create({ email, metadata });
};

export const createSubscription = async (customerId: string, plan: SubscriptionPlan, metadata?: Record<string, string>) => {
  const additionalItems = usagePriceIds.map((price) => ({ price }));
  return stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: planToPriceId[plan] }, ...additionalItems],
    payment_behavior: 'default_incomplete',
    expand: ['latest_invoice.payment_intent'],
    metadata
  });
};

export const reportUsage = async (subscriptionItemId: string, quantity: number, timestamp = Math.floor(Date.now() / 1000)) => {
  return stripe.subscriptionItems.createUsageRecord(subscriptionItemId, {
    quantity,
    timestamp,
    action: 'increment'
  });
};

export const cancelSubscription = async (subscriptionId: string, atPeriodEnd = true) => {
  return stripe.subscriptions.update(subscriptionId, { cancel_at_period_end: atPeriodEnd });
};

export const createCheckoutSession = async (customerId: string, plan: SubscriptionPlan, successUrl: string, cancelUrl: string) =>
  stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: planToPriceId[plan], quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl
  });

export const createCustomerPortalSession = async (customerId: string, returnUrl: string) => {
  return stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl
  });
};

export const verifyWebhookSignature = (payload: Buffer, signature: string) => {
  return stripe.webhooks.constructEvent(payload, signature, env.STRIPE_WEBHOOK_SECRET);
};

