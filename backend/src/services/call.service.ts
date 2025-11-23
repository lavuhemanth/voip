import twilio from 'twilio';
import type { CallInstance } from 'twilio/lib/rest/api/v2010/account/call';
import { env } from '../config/env.js';
import { tenantQuery } from '../lib/tenant-db.js';
import type { CallLog } from '../models/call-log.js';
import { ensureTenantOwnsNumber } from './phone-number.service.js';
import { trackUsage } from './billing.service.js';

const client = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);

export interface OutboundCallPayload {
  tenantId: string;
  fromNumber: string;
  toNumber: string;
  callerId?: string;
  userId?: string;
}

export const placeOutboundCall = async ({ tenantId, fromNumber, toNumber, callerId, userId }: OutboundCallPayload) => {
  await ensureTenantOwnsNumber(tenantId, fromNumber);
  const call: CallInstance = await client.calls.create({
    url: `${env.APP_BASE_URL}/tenant/call/events`,
    to: toNumber,
    from: callerId ?? fromNumber,
    sipAuthUsername: env.TWILIO_AOR
  });

  await tenantQuery(
    tenantId,
    `
      INSERT INTO core.call_logs (organization_id, user_id, call_id, from_number, to_number, direction, status)
      VALUES ($1, $2, $3, $4, $5, 'outbound', 'in_progress')
    `,
    [tenantId, userId ?? null, call.sid, fromNumber, toNumber]
  );

  return call;
};

export interface CallEventPayload {
  CallSid: string;
  CallStatus: string;
  From: string;
  To: string;
  Direction: string;
  RecordingUrl?: string;
  RecordingDuration?: string;
  CallDuration?: string;
  tenantId: string;
}

export const handleCallEvent = async (payload: CallEventPayload) => {
  const durationSeconds = Number(payload.CallDuration ?? payload.RecordingDuration ?? 0);

  await tenantQuery(
    payload.tenantId,
    `
      UPDATE core.call_logs
      SET status = $2,
          recording_url = COALESCE($3, recording_url),
          duration_seconds = GREATEST(duration_seconds, $4),
          updated_at = now()
      WHERE call_id = $1
    `,
    [payload.CallSid, payload.CallStatus, payload.RecordingUrl ?? null, durationSeconds]
  );

  if (payload.CallStatus === 'completed' && durationSeconds > 0) {
    const minutes = Math.max(1, Math.ceil(durationSeconds / 60));
    const metric = payload.Direction?.toLowerCase().startsWith('inbound') ? 'inbound_minutes' : 'outbound_minutes';
    await trackUsage(payload.tenantId, metric, minutes);

    if (payload.RecordingUrl) {
      const storageMb = Math.max(1, Math.ceil(durationSeconds * 0.008));
      await trackUsage(payload.tenantId, 'recording_storage_mb', storageMb);
    }
  }
};

export interface CallLogFilters {
  direction?: 'inbound' | 'outbound';
  status?: string;
  from?: Date;
  to?: Date;
  search?: string;
  limit?: number;
}

export const listCallLogs = async (tenantId: string, filters: CallLogFilters = {}) => {
  const conditions: string[] = ['organization_id = $1'];
  const params: unknown[] = [tenantId];

  if (filters.direction) {
    conditions.push(`direction = $${params.length + 1}`);
    params.push(filters.direction);
  }

  if (filters.status) {
    conditions.push(`status = $${params.length + 1}`);
    params.push(filters.status);
  }

  if (filters.from) {
    conditions.push(`created_at >= $${params.length + 1}`);
    params.push(filters.from);
  }

  if (filters.to) {
    conditions.push(`created_at <= $${params.length + 1}`);
    params.push(filters.to);
  }

  if (filters.search) {
    conditions.push(`(from_number ILIKE $${params.length + 1} OR to_number ILIKE $${params.length + 1})`);
    params.push(`%${filters.search}%`);
  }

  const limit = Math.min(Math.max(filters.limit ?? 200, 1), 500);

  const result = await tenantQuery<CallLog>(
    tenantId,
    `
      SELECT *
      FROM core.call_logs
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `,
    params
  );
  return result.rows;
};

