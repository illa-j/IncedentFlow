import { z } from 'zod';

export const STATUS_PAGE_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/;

export const statusPageSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  is_public: z.boolean(),
  monitor_ids: z.array(z.string()),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});

export type StatusPage = z.infer<typeof statusPageSchema>;

export const statusPageFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required.')
    .max(120, 'Title must be 120 characters or fewer.'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Slug must be at least 3 characters.')
    .max(64, 'Slug must be 64 characters or fewer.')
    .regex(
      STATUS_PAGE_SLUG_PATTERN,
      'Use lowercase letters, numbers and hyphens; start and end with a letter or number.',
    ),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be 500 characters or fewer.'),
  is_public: z.boolean(),
});

export type StatusPageFormValues = z.infer<typeof statusPageFormSchema>;

const publicMonitorStatusSchema = z.enum([
  'pending',
  'operational',
  'degraded',
  'down',
]);

const incidentSeveritySchema = z.enum(['minor', 'major', 'critical']);
const incidentStatusSchema = z.enum([
  'investigating',
  'identified',
  'monitoring',
  'resolved',
]);

export const publicStatusMonitorSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: publicMonitorStatusSchema,
  last_checked_at: z.string().nullable(),
  uptime_24h: z.number().nullable(),
  uptime_90d: z.number().nullable(),
  avg_latency_ms: z.number().int().nullable(),
});

export type PublicStatusMonitor = z.infer<typeof publicStatusMonitorSchema>;

export const publicStatusIncidentUpdateSchema = z.object({
  message: z.string(),
  status: incidentStatusSchema.nullable(),
  created_at: z.string().nullable(),
});

export const publicStatusIncidentSchema = z.object({
  id: z.string(),
  monitor_id: z.string(),
  monitor_name: z.string(),
  title: z.string(),
  severity: incidentSeveritySchema,
  status: incidentStatusSchema,
  started_at: z.string(),
  updates: z.array(publicStatusIncidentUpdateSchema),
});

export type PublicStatusIncident = z.infer<typeof publicStatusIncidentSchema>;

export const publicStatusPageSchema = z.object({
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  updated_at: z.string().nullable(),
  monitors: z.array(publicStatusMonitorSchema),
  active_incidents: z.array(publicStatusIncidentSchema),
});

export type PublicStatusPage = z.infer<typeof publicStatusPageSchema>;
