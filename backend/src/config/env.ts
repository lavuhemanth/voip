import { config } from 'dotenv';
import { z } from 'zod';

config();

const bool = (value: string | undefined, fallback = false) =>
  value === undefined ? fallback : ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(8080),
  APP_BASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('1h'),
  REFRESH_TOKEN_SECRET: z.string().min(16),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  DATABASE_URL: z.string().url(),
  DATABASE_SSL: z
    .string()
    .optional()
    .transform((value) => bool(value)),
  STRIPE_SECRET_KEY: z.string(),
  STRIPE_WEBHOOK_SECRET: z.string(),
  STRIPE_PRICE_BASIC: z.string(),
  STRIPE_PRICE_BUSINESS: z.string(),
  STRIPE_PRICE_ENTERPRISE: z.string(),
  STRIPE_PRICE_USAGE_OUTBOUND: z.string().optional(),
  STRIPE_PRICE_USAGE_INBOUND: z.string().optional(),
  STRIPE_PRICE_USAGE_RECORDING: z.string().optional(),
  STRIPE_PRICE_USAGE_SMS: z.string().optional(),
  TWILIO_ACCOUNT_SID: z.string(),
  TWILIO_AUTH_TOKEN: z.string(),
  TWILIO_API_KEY: z.string(),
  TWILIO_API_SECRET: z.string(),
  TWILIO_SIP_DOMAIN: z.string(),
  TWILIO_AOR: z.string(),
  TWILIO_TRUNK_SID: z.string().optional(),
  TWILIO_VOICE_APPLICATION_SID: z.string().optional(),
  TWILIO_SMS_APPLICATION_SID: z.string().optional(),
  FREESWITCH_EVENT_SOCKET: z.string(),
  FREESWITCH_EVENT_PASSWORD: z.string(),
  FREESWITCH_WSS_URL: z.string().url(),
  AWS_S3_BUCKET: z.string(),
  AWS_REGION: z.string(),
  ICE_SERVERS: z
    .string()
    .default('[]')
    .transform((value) => {
      try {
        return JSON.parse(value);
      } catch (error) {
        throw new Error('ICE_SERVERS must be a valid JSON array');
      }
    })
});

export const env = envSchema.parse(process.env);
export const isProduction = env.NODE_ENV === 'production';

