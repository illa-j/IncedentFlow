import { z } from 'zod';

export const incidentStatusSchema = z.enum([
  'investigating',
  'identified',
  'monitoring',
  'resolved',
]);

export type IncidentStatus = z.infer<typeof incidentStatusSchema>;

export const incidentSeveritySchema = z.enum(['minor', 'major', 'critical']);
export type IncidentSeverity = z.infer<typeof incidentSeveritySchema>;

export const incidentSourceSchema = z.enum(['probe', 'manual']);
export type IncidentSource = z.infer<typeof incidentSourceSchema>;

export const incidentUpdateSchema = z.object({
  id: z.string(),
  incident_id: z.string(),
  status: incidentStatusSchema.nullable(),
  message: z.string(),
  author_type: z.enum(['user', 'admin', 'system']),
  author_id: z.string().nullable(),
  created_at: z.string().nullable(),
});

export type IncidentUpdate = z.infer<typeof incidentUpdateSchema>;

export const incidentSchema = z.object({
  id: z.string(),
  monitor_id: z.string(),
  monitor_name: z.string(),
  title: z.string(),
  severity: incidentSeveritySchema,
  status: incidentStatusSchema,
  source: incidentSourceSchema,
  started_at: z.string(),
  resolved_at: z.string().nullable(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});

export type Incident = z.infer<typeof incidentSchema>;

export const incidentDetailSchema = incidentSchema.extend({
  updates: z.array(incidentUpdateSchema),
});

export type IncidentDetail = z.infer<typeof incidentDetailSchema>;

export const incidentUpdateFormSchema = z
  .object({
    message: z.string().max(2000, 'Message must be 2000 characters or fewer.'),
    status: z.union([incidentStatusSchema, z.literal('')]),
  })
  .superRefine((value, context) => {
    if (!value.message.trim() && !value.status) {
      context.addIssue({
        code: 'custom',
        path: ['message'],
        message: 'Write an update or choose a new status.',
      });
    }
  });

export type IncidentUpdateFormValues = z.infer<typeof incidentUpdateFormSchema>;
