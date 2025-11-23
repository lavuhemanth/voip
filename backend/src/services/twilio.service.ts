import twilio from 'twilio';
import type { AvailablePhoneNumberInstance } from 'twilio/lib/rest/api/v2010/account/availablePhoneNumber';
import type { CreateIncomingPhoneNumberInstanceOptions } from 'twilio/lib/rest/api/v2010/account/incomingPhoneNumber';
import type { CountryResource } from 'twilio/lib/rest/pricing/v2/voice/country';
import { env } from '../config/env.js';

const client = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);

export interface NumberSearchFilters {
  country: string;
  areaCode?: string;
  contains?: string;
  capabilities?: ('sms' | 'mms' | 'voice')[];
  limit?: number;
}

export const searchPhoneNumbers = async ({
  country,
  areaCode,
  contains,
  capabilities,
  limit = 10
}: NumberSearchFilters): Promise<AvailablePhoneNumberInstance[]> => {
  const filters: Record<string, unknown> = {
    limit,
    contains,
    areaCode
  };

  if (capabilities?.length) {
    for (const capability of capabilities) {
      filters[`capabilities.${capability}`] = true;
    }
  }

  return client.availablePhoneNumbers(country).local.list(filters);
};

interface PurchaseOptions {
  friendlyName?: string;
  tenantSlug?: string;
}

export const purchaseNumber = async (phoneNumber: string, options: PurchaseOptions = {}) => {
  const webhookSuffix = options.tenantSlug ? `?tenantSlug=${options.tenantSlug}` : '';
  const payload: CreateIncomingPhoneNumberInstanceOptions = {
    phoneNumber,
    friendlyName: options.friendlyName,
    voiceUrl: `${env.APP_BASE_URL}/tenant/call/events${webhookSuffix}`,
    voiceMethod: 'POST',
    smsUrl: `${env.APP_BASE_URL}/tenant/sms/inbound${webhookSuffix}`,
    smsMethod: 'POST'
  };

  if (env.TWILIO_VOICE_APPLICATION_SID) {
    payload.voiceApplicationSid = env.TWILIO_VOICE_APPLICATION_SID;
  }
  if (env.TWILIO_SMS_APPLICATION_SID) {
    payload.smsApplicationSid = env.TWILIO_SMS_APPLICATION_SID;
  }

  return client.incomingPhoneNumbers.create(payload);
};

export const fetchVoicePricing = async (country: string): Promise<CountryResource> => {
  return client.pricing.v2.voice.countries(country).fetch();
};

export const configureSipDomain = async (domainSid: string, friendlyName: string) => {
  return client.sip.domains(domainSid).update({
    friendlyName,
    voiceMethod: 'POST',
    voiceUrl: `${env.APP_BASE_URL}/tenant/call/events`
  });
};

export const sendSmsMessage = async (from: string, to: string, body: string, statusCallbackUrl?: string) => {
  return client.messages.create({
    from,
    to,
    body,
    statusCallback: statusCallbackUrl
  });
};

export const createSipCredentialList = async (friendlyName: string) => {
  return client.sip.credentialLists.create({ friendlyName });
};

export const upsertSipCredential = async (credentialListSid: string, username: string, password: string) => {
  const credentials = await client.sip.credentialLists(credentialListSid).credentials.list({ limit: 100 });
  const existing = credentials.find((cred) => cred.username === username);
  if (existing) {
    return client.sip.credentialLists(credentialListSid).credentials(existing.sid).update({ password });
  }
  return client.sip.credentialLists(credentialListSid).credentials.create({ username, password });
};

export const linkCredentialListToDomain = async (domainSid: string, credentialListSid: string) => {
  return client.sip.domains(domainSid).credentialListMappings.create({ credentialListSid });
};

export const configureSipTrunk = async (trunkSid: string, options: { termination?: { callerId?: string }; originationUrls?: string[] }) => {
  const updates: Record<string, unknown> = {};
  if (options.termination?.callerId) {
    updates.callerId = options.termination.callerId;
  }
  if (options.originationUrls?.length) {
    updates.originationUrls = options.originationUrls.map((value) => ({
      friendlyName: `freeswitch-${value}`,
      sipUrl: value,
      priority: 10,
      weight: 10,
      enabled: true
    }));
  }

  if (Object.keys(updates).length === 0) {
    return client.trunking.v1.trunks(trunkSid).fetch();
  }

  return client.trunking.v1.trunks(trunkSid).update(updates);
};

