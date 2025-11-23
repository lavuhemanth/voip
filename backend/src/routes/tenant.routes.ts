import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { tenantContext } from '../middleware/tenantContext.js';
import { audit } from '../middleware/audit.js';
import { purchaseNumberForTenant, assignNumber, searchMarketplaceNumbers, listNumbersForTenant } from '../services/phone-number.service.js';
import { createExtension, listExtensions } from '../services/extension.service.js';
import { createTenantSubscription, getTenantSubscription, getUsageSummary } from '../services/billing.service.js';
import { placeOutboundCall, handleCallEvent, listCallLogs } from '../services/call.service.js';
import { getDashboardMetrics } from '../services/analytics.service.js';
import { sendSmsForTenant, recordInboundSms, updateSmsStatus } from '../services/sms.service.js';
import { listTenantUsers } from '../services/user.service.js';
import { listIvrFlows, upsertIvrFlow } from '../services/ivr.service.js';

const router = Router();

const callEventSchema = z.object({
  CallSid: z.string(),
  CallStatus: z.string(),
  From: z.string(),
  To: z.string(),
  Direction: z.string(),
  RecordingUrl: z.string().optional(),
  RecordingDuration: z.string().optional(),
  CallDuration: z.string().optional(),
  tenantSlug: z.string().optional(),
  tenantId: z.string().optional()
});

router.post('/call/events', tenantContext, async (req, res) => {
  const payload = callEventSchema.parse({ ...req.body, tenantSlug: req.query.tenantSlug, tenantId: req.query.tenantId });
  await handleCallEvent({
    ...payload,
    tenantId: req.tenantId!
  });
  res.status(200).send('OK');
});

const inboundSmsSchema = z.object({
  MessageSid: z.string(),
  From: z.string(),
  To: z.string(),
  Body: z.string().min(1),
  SmsStatus: z.string().optional()
});

router.post('/sms/inbound', tenantContext, async (req, res) => {
  const payload = inboundSmsSchema.parse(req.body);
  await recordInboundSms({ tenantId: req.tenantId!, ...payload });
  res.status(200).send('OK');
});

const smsEventSchema = z.object({
  MessageSid: z.string(),
  SmsStatus: z.string()
});

router.post('/sms/events', tenantContext, async (req, res) => {
  const payload = smsEventSchema.parse(req.body);
  await updateSmsStatus(req.tenantId!, payload.MessageSid, payload.SmsStatus);
  res.status(200).send('OK');
});

router.use(tenantContext, authenticate);

const purchaseSchema = z.object({
  phoneNumber: z.string(),
  country: z.string(),
  region: z.string().optional(),
  friendlyName: z.string().optional(),
  pricePerMonth: z.number().positive()
});

const marketplaceQuerySchema = z.object({
  country: z
    .string()
    .min(2)
    .max(2),
  areaCode: z.string().optional(),
  contains: z.string().optional(),
  limit: z
    .coerce.number()
    .min(1)
    .max(30)
    .optional(),
  capabilities: z
    .preprocess((value) => {
      if (!value) return undefined;
      if (Array.isArray(value)) {
        return value;
      }
      return (value as string).split(',').map((cap) => cap.trim());
    }, z.array(z.enum(['voice', 'sms'])).optional())
});

router.get('/phone-numbers/marketplace', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const filters = marketplaceQuerySchema.parse(req.query);
  const numbers = await searchMarketplaceNumbers(filters);
  res.json(numbers);
});

router.post('/phone-numbers/purchase', authorize('tenant_admin'), audit('tenant.number.purchase'), async (req, res) => {
  const payload = purchaseSchema.parse(req.body);
  const result = await purchaseNumberForTenant({ tenantId: req.tenantId!, tenantSlug: req.tenantSlug, ...payload });
  res.status(201).json(result);
});

router.get('/phone-numbers', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const numbers = await listNumbersForTenant(req.tenantId!);
  res.json(numbers);
});

const assignSchema = z.object({
  phoneNumberId: z.string().uuid(),
  userId: z.string().uuid().optional(),
  extension: z.string().optional()
});

router.post('/phone-numbers/assign', authorize('tenant_admin', 'supervisor'), audit('tenant.number.assign'), async (req, res) => {
  const payload = assignSchema.parse(req.body);
  await assignNumber(req.tenantId!, payload.phoneNumberId, payload.userId, payload.extension);
  res.status(204).send();
});

const extensionSchema = z.object({
  extension: z.string(),
  userId: z.string().uuid().optional(),
  ringTimeout: z.number().min(5).max(120).optional(),
  allowExternal: z.boolean().optional()
});

router.post('/extensions/create', authorize('tenant_admin', 'supervisor'), audit('tenant.extension.create'), async (req, res) => {
  const payload = extensionSchema.parse(req.body);
  await createExtension({ tenantId: req.tenantId!, ...payload });
  res.status(201).send();
});

router.get('/extensions', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const extensions = await listExtensions(req.tenantId!);
  res.json(extensions);
});

const billingSchema = z.object({
  customerId: z.string(),
  plan: z.enum(['basic', 'business', 'enterprise'])
});

router.post('/billing/create-subscription', authorize('tenant_admin'), async (req, res) => {
  const payload = billingSchema.parse(req.body);
  const subscription = await createTenantSubscription(req.tenantId!, payload.customerId, payload.plan);
  res.json(subscription);
});

router.get('/billing/subscription', authorize('tenant_admin'), async (req, res) => {
  const subscription = await getTenantSubscription(req.tenantId!);
  res.json(subscription);
});

router.get('/billing/usage', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const usage = await getUsageSummary(req.tenantId!);
  res.json(usage);
});

const outboundSchema = z.object({
  fromNumber: z.string(),
  toNumber: z.string(),
  callerId: z.string().optional()
});

router.post('/call/outbound', authorize('tenant_admin', 'supervisor', 'agent'), async (req, res) => {
  const payload = outboundSchema.parse(req.body);
  const result = await placeOutboundCall({ tenantId: req.tenantId!, ...payload, userId: req.user?.id });
  res.json(result);
});

router.get('/users', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const users = await listTenantUsers(req.tenantId!);
  res.json(users);
});

const smsSendSchema = z.object({
  fromNumber: z.string(),
  toNumber: z.string(),
  body: z.string().min(1).max(1600)
});

router.post('/sms/send', authorize('tenant_admin', 'supervisor', 'agent'), async (req, res) => {
  const payload = smsSendSchema.parse(req.body);
  const response = await sendSmsForTenant({
    tenantId: req.tenantId!,
    tenantSlug: req.tenantSlug,
    ...payload,
    userId: req.user?.id
  });
  res.json({ sid: response.sid, status: response.status });
});

const ivrSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2),
  entryNodeId: z.string().min(1),
  nodes: z.array(
    z.object({
      id: z.string(),
      type: z.enum(['menu', 'prompt', 'action']),
      prompt: z.string().optional(),
      action: z.enum(['transfer', 'voicemail', 'queue', 'ivr']).optional(),
      actionTarget: z.string().optional(),
      options: z.record(z.string()).optional()
    })
  )
});

router.get('/ivr', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const flows = await listIvrFlows(req.tenantId!);
  res.json(flows);
});

router.post('/ivr', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const payload = ivrSchema.parse(req.body);
  const flow = await upsertIvrFlow(req.tenantId!, payload);
  res.json(flow);
});

const callLogsQuerySchema = z.object({
  direction: z.enum(['inbound', 'outbound']).optional(),
  status: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  search: z.string().optional(),
  limit: z
    .coerce.number()
    .min(1)
    .max(500)
    .optional()
});

router.get('/call/logs', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const queryFilters = callLogsQuerySchema.parse(req.query);
  const logs = await listCallLogs(req.tenantId!, queryFilters);
  res.json(logs);
});

router.get('/analytics/dashboard', authorize('tenant_admin', 'supervisor'), async (req, res) => {
  const metrics = await getDashboardMetrics(req.tenantId!);
  res.json(metrics);
});

export default router;

