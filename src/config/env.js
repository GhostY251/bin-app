import 'dotenv/config';
import { z } from 'zod';

// An empty value in .env ("DEPOT_LAT=") must count as "not set".
const emptyToUndefined = (v) => (v === '' ? undefined : v);
const optionalNumber = z.preprocess(emptyToUndefined, z.coerce.number().optional());
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const boolString = z.enum(['true', 'false']).default('true').transform((v) => v === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  PUBLIC_BASE_URL: z.string().url().default('http://localhost:3000'),
  CORS_ORIGINS: z.string().default(''),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),

  DATABASE_URL: z.string().min(1),
  SHADOW_DATABASE_URL: optionalString,
  TEST_DATABASE_URL: optionalString,

  MQTT_URL: z.string().regex(/^mqtts?:\/\//, 'must start with mqtt:// or mqtts://'),
  MQTT_USERNAME: optionalString,
  MQTT_PASSWORD: optionalString,
  MQTT_CLIENT_ID: z.string().min(1).default('smartbin-backend'),
  MQTT_CA_FILE: optionalString,
  MQTT_REJECT_UNAUTHORIZED: boolString,

  ADMIN_USERNAME: z.string().min(3).default('admin'),
  ADMIN_PASSWORD: z.string().min(12, 'must be at least 12 characters'),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(7),

  DEFAULT_REPORT_INTERVAL_S: z.coerce.number().int().positive().default(60),
  OFFLINE_AFTER_FACTOR: z.coerce.number().positive().default(3),

  STATUS_CONFIRM_READINGS: z.coerce.number().int().min(1).default(3),
  HYSTERESIS_POINTS: z.coerce.number().min(0).default(5),
  MAX_UNASSIGNED_BINS: z.coerce.number().int().positive().default(20),

  N8N_WEBHOOK_URL: optionalString,
  N8N_WEBHOOK_SECRET: optionalString,

  ORS_API_KEY: optionalString,
  DEPOT_LAT: optionalNumber,
  DEPOT_LNG: optionalNumber,
  ROAD_FACTOR: z.coerce.number().positive().default(1.3),
  AVG_SPEED_KMH: z.coerce.number().positive().default(25),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(` - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;