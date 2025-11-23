import { env } from '../config/env.js';
import { tenantQuery } from '../lib/tenant-db.js';
import { ensureTenantOwnsNumber } from './phone-number.service.js';
import { sendSmsMessage } from './twilio.service.js';
import { trackUsage } from './billing.service.js';

export interface SendSmsPayload {
  tenantId: string;
  tenantSlug?: string;
  fromNumber: string;
  toNumber: string;
  body: string;
  userId?: string;
  statusCallbackUrl?: string;
}

export const sendSmsForTenant = async ({ tenantId, tenantSlug, fromNumber, toNumber, body, userId, statusCallbackUrl }: SendSmsPayload) => {
  await ensureTenantOwnsNumber(tenantId, fromNumber);
  const callbackUrl = statusCallbackUrl ?? (tenantSlug ? `${env.APP_BASE_URL}/tenant/sms/events?tenantSlug=${tenantSlug}` : undefined);
  const message = await sendSmsMessage(fromNumber, toNumber, body, callbackUrl);

  await tenantQuery(
    tenantId,
    `
      INSERT INTO core.sms_messages (organization_id, user_id, from_number, to_number, direction, body, provider_sid, status)
      VALUES ($1, $2, $3, $4, 'outbound', $5, $6, $7)
    `,
    [tenantId, userId ?? null, fromNumber, toNumber, body, message.sid, message.status]
  );

  await trackUsage(tenantId, 'sms_messages', 1);

  return message;
};

export interface InboundSmsPayload {
  tenantId: string;
  From: string;
  To: string;
  Body: string;
  MessageSid: string;
  SmsStatus?: string;
}

export const recordInboundSms = async ({ tenantId, From, To, Body, MessageSid, SmsStatus }: InboundSmsPayload) => {
  await tenantQuery(
    tenantId,
    `
      INSERT INTO core.sms_messages (organization_id, from_number, to_number, direction, body, provider_sid, status)
      VALUES ($1, $2, $3, 'inbound', $4, $5, $6)
      ON CONFLICT (organization_id, provider_sid)
      DO UPDATE SET status = excluded.status, body = excluded.body
    `,
    [tenantId, From, To, Body, MessageSid, SmsStatus ?? 'received']
  );
  await trackUsage(tenantId, 'sms_messages', 1);
};

export const updateSmsStatus = async (tenantId: string, messageSid: string, status: string) => {
  await tenantQuery(
    tenantId,
    `
      UPDATE core.sms_messages
      SET status = $2, updated_at = now()
      WHERE organization_id = $1 AND provider_sid = $3
    `,
    [tenantId, status, messageSid]
  );
};

