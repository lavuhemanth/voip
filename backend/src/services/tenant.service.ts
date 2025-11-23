import { randomUUID } from 'crypto';
import { query, withTransaction } from '../config/database.js';
import { logger } from '../config/logger.js';
import type { Organization, SubscriptionPlan } from '../models/organization.js';
import type { User } from '../models/user.js';
import { hashPassword } from '../utils/password.js';
import { slugify } from '../utils/slug.js';
import { createCustomer, createSubscription } from './stripe.service.js';

export interface RegisterTenantInput {
  organizationName: string;
  email: string;
  password: string;
  plan: SubscriptionPlan;
}

export const registerTenant = async ({ organizationName, email, password, plan }: RegisterTenantInput) => {
  const slug = `${slugify(organizationName)}-${Math.floor(Math.random() * 999)}`;
  const passwordHash = await hashPassword(password);

  return withTransaction(async (client) => {
    const orgResult = await client.query<Organization>(
      `
        INSERT INTO core.organizations (name, slug, plan, status)
        VALUES ($1, $2, $3, 'trial')
        RETURNING *
      `,
      [organizationName, slug, plan]
    );

    const organization = orgResult.rows[0];

    const userResult = await client.query<User>(
      `
        INSERT INTO core.users (organization_id, email, password_hash, display_name, role)
        VALUES ($1, $2, $3, $4, 'tenant_admin')
        RETURNING id, organization_id AS "organizationId", email, role, display_name AS "displayName"
      `,
      [organization.id, email.toLowerCase(), passwordHash, organizationName]
    );

    let stripeCustomerId: string | undefined;
    let stripeSubscriptionId: string | undefined;

    try {
      const customer = await createCustomer(email, { organizationId: organization.id });
      const subscription = await createSubscription(customer.id, plan, { organizationId: organization.id });
      stripeCustomerId = customer.id;
      stripeSubscriptionId = subscription.id;

      await client.query(
        `
          INSERT INTO core.subscriptions (organization_id, stripe_customer_id, stripe_subscription_id, plan, status, current_period_start, current_period_end)
          VALUES ($1, $2, $3, $4, $5, to_timestamp($6), to_timestamp($7))
        `,
        [
          organization.id,
          customer.id,
          subscription.id,
          plan,
          subscription.status,
          subscription.current_period_start,
          subscription.current_period_end
        ]
      );
    } catch (error) {
      logger.warn('Stripe provisioning failed, continuing without subscription', { error });
    }

    await client.query(
      `
        UPDATE core.organizations
        SET billing_customer_id = COALESCE($2, billing_customer_id),
            stripe_subscription_id = COALESCE($3, stripe_subscription_id)
        WHERE id = $1
      `,
      [organization.id, stripeCustomerId, stripeSubscriptionId]
    );

    return {
      organization,
      adminUser: userResult.rows[0],
      slug
    };
  });
};

export const provisionTenantBySuperAdmin = async (payload: RegisterTenantInput & { domain?: string }) => {
  return registerTenant(payload);
};

export const listTenants = async () => {
  const result = await query<Organization>(`SELECT * FROM core.organizations ORDER BY created_at DESC`);
  return result.rows;
};

export const getTenantUsageSummary = async (organizationId: string) => {
  const result = await query(
    `
      SELECT metric, SUM(quantity) AS quantity
      FROM core.usage_counters
      WHERE organization_id = $1
      GROUP BY metric
    `,
    [organizationId]
  );
  return result.rows;
};

