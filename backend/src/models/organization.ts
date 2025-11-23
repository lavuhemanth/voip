export type OrganizationStatus = 'active' | 'suspended' | 'trial';
export type SubscriptionPlan = 'basic' | 'business' | 'enterprise';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  plan: SubscriptionPlan;
  status: OrganizationStatus;
  billingCustomerId?: string;
  stripeSubscriptionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

