import { tenantQuery } from '../lib/tenant-db.js';
import type { PhoneNumber } from '../models/phone-number.js';
import { fetchVoicePricing, purchaseNumber, searchPhoneNumbers } from './twilio.service.js';

export const ensureTenantOwnsNumber = async (tenantId: string, number: string) => {
  const result = await tenantQuery<{ id: string }>(
    tenantId,
    `
      SELECT id
      FROM core.phone_numbers
      WHERE organization_id = $1
        AND e164_number = $2
      LIMIT 1
    `,
    [tenantId, number]
  );

  if (!result.rows[0]) {
    const error = new Error('Number is not assigned to this tenant') as Error & { statusCode?: number };
    error.statusCode = 400;
    throw error;
  }
};

export const listNumbersForTenant = async (tenantId: string) => {
  const result = await tenantQuery<PhoneNumber>(
    tenantId,
    `
      SELECT *
      FROM core.phone_numbers
      ORDER BY created_at DESC
    `
  );
  return result.rows;
};

export interface MarketplaceNumber {
  sid: string;
  phoneNumber: string;
  friendlyName?: string;
  locality?: string;
  region?: string;
  isoCountry: string;
  capabilities: string[];
  monthlyPrice: number;
  currency: string;
}

export const searchMarketplaceNumbers = async (filters: { country: string; areaCode?: string; contains?: string; limit?: number; capabilities?: ('sms' | 'voice')[] }) => {
  const [numbers, pricing] = await Promise.all([
    searchPhoneNumbers({
      country: filters.country,
      areaCode: filters.areaCode,
      contains: filters.contains,
      limit: filters.limit,
      capabilities: filters.capabilities
    }),
    fetchVoicePricing(filters.country.toUpperCase())
  ]);

  const localPricing = pricing?.phone_number_prices?.find((price) => price.number_type === 'local');
  const monthlyPrice = Number(localPricing?.current_price ?? 1);
  const currency = localPricing?.currency ?? 'USD';

  return numbers.map<MarketplaceNumber>((number) => ({
    sid: number.sid,
    phoneNumber: number.phoneNumber,
    friendlyName: number.friendlyName,
    locality: number.locality,
    region: number.region ?? number.rateCenter ?? undefined,
    isoCountry: number.isoCountry ?? filters.country,
    capabilities: Object.entries(number.capabilities ?? {})
      .filter(([, supported]) => supported)
      .map(([capability]) => capability),
    monthlyPrice,
    currency
  }));
};

export interface PurchaseNumberPayload {
  tenantId: string;
  tenantSlug?: string;
  phoneNumber: string;
  country: string;
  region?: string;
  friendlyName?: string;
  pricePerMonth: number;
}

export const purchaseNumberForTenant = async (payload: PurchaseNumberPayload & { tenantSlug?: string }) => {
  const { tenantId, tenantSlug, phoneNumber, country, region, friendlyName, pricePerMonth } = payload;
  const twilioNumber = await purchaseNumber(phoneNumber, {
    friendlyName,
    tenantSlug
  });

  await tenantQuery(
    tenantId,
    `
      INSERT INTO core.phone_numbers (organization_id, e164_number, country, region, friendly_name, provider_sid, price_per_month, capabilities)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `,
    [tenantId, twilioNumber.phoneNumber, country, region, friendlyName, twilioNumber.sid, pricePerMonth, ['voice', 'sms']]
  );

  return twilioNumber;
};

export const assignNumber = async (tenantId: string, numberId: string, userId?: string, extension?: string) => {
  await tenantQuery(
    tenantId,
    `
      UPDATE core.phone_numbers
      SET user_id = COALESCE($2, user_id), assigned_extension = COALESCE($3, assigned_extension)
      WHERE id = $1
    `,
    [numberId, userId ?? null, extension ?? null]
  );
};

