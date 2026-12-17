import { z } from 'zod';

export const monitorStatusSchema = z.enum([
  'pending',
  'operational',
  'degraded',
  'down',
]);

export type MonitorStatus = z.infer<typeof monitorStatusSchema>;

export const monitorRangeSchema = z.enum(['1h', '24h', '7d', '30d']);
export type MonitorRange = z.infer<typeof monitorRangeSchema>;

export const monitorSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  method: z.string(),
  expected_status: z.number().int(),
  interval_seconds: z.number().int(),
  timeout_seconds: z.number().int(),
  is_active: z.boolean(),
  status: monitorStatusSchema,
  consecutive_failures: z.number().int(),
  failure_threshold: z.number().int(),
  last_status_code: z.number().int().nullable(),
  last_latency_ms: z.number().int().nullable(),
  last_error: z.string().nullable(),
  last_checked_at: z.string().nullable(),
  next_check_at: z.string(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
  uptime_24h: z.number().nullable(),
  uptime_90d: z.number().nullable(),
  avg_latency_ms: z.number().int().nullable(),
});

export type Monitor = z.infer<typeof monitorSchema>;

export const monitorCheckSchema = z.object({
  id: z.number().nullable(),
  monitor_id: z.string(),
  checked_at: z.string(),
  region: z.string(),
  status_code: z.number().int().nullable(),
  latency_ms: z.number().int().nullable(),
  ok: z.boolean(),
  error_code: z.string().nullable(),
  error_message: z.string().nullable(),
});

export type MonitorCheck = z.infer<typeof monitorCheckSchema>;

export const monitorDetailSchema = monitorSchema.extend({
  recent_checks: z.array(monitorCheckSchema),
});

export type MonitorDetail = z.infer<typeof monitorDetailSchema>;

export const monitorStatsPointSchema = z.object({
  bucket_start: z.string(),
  total_checks: z.number().int(),
  successful_checks: z.number().int(),
  avg_latency_ms: z.number().int().nullable(),
  min_latency_ms: z.number().int().nullable(),
  max_latency_ms: z.number().int().nullable(),
});

export type MonitorStatsPoint = z.infer<typeof monitorStatsPointSchema>;

export const monitorStatsSchema = z.object({
  monitor_id: z.string(),
  range: z.string(),
  uptime_percent: z.number().nullable(),
  avg_latency_ms: z.number().int().nullable(),
  points: z.array(monitorStatsPointSchema),
});

export type MonitorStats = z.infer<typeof monitorStatsSchema>;

export const createMonitorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name must be 120 characters or fewer.'),
  url: z
    .string()
    .trim()
    .min(1, 'URL is required.')
    .max(2048, 'URL must not exceed 2048 characters.')
    .regex(/^https?:\/\//, 'URL must start with http:// or https://.')
    .url('Enter a valid URL.'),
  expected_status: z
    .number()
    .int('Expected status must be a whole number.')
    .min(100, 'Expected status must be between 100 and 599.')
    .max(599, 'Expected status must be between 100 and 599.'),
  interval_seconds: z
    .number()
    .int()
    .min(30, 'Interval must be at least 30 seconds.')
    .max(86400, 'Interval must not exceed 24 hours.'),
  timeout_seconds: z
    .number()
    .int()
    .min(1, 'Timeout must be at least 1 second.')
    .max(30, 'Timeout must not exceed 30 seconds.'),
  failure_threshold: z
    .number()
    .int()
    .min(1, 'Threshold must be at least 1.')
    .max(10, 'Threshold must not exceed 10.'),
});

export type CreateMonitorValues = z.infer<typeof createMonitorSchema>;

export const updateMonitorSchema = createMonitorSchema.extend({
  is_active: z.boolean(),
});

export type UpdateMonitorValues = z.infer<typeof updateMonitorSchema>;

export type MonitorUpdateInput = {
  readonly name?: string;
  readonly url?: string;
  readonly expected_status?: number;
  readonly interval_seconds?: number;
  readonly timeout_seconds?: number;
  readonly failure_threshold?: number;
  readonly is_active?: boolean;
};
