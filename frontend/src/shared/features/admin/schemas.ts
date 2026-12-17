import { z } from 'zod';

export const adminSchema = z.object({
  id: z.string(),
  username: z.string(),
  is_owner: z.boolean(),
});
export type Admin = z.infer<typeof adminSchema>;

export const adminLoginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters.')
    .max(100, 'Username must be 100 characters or fewer.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128, 'Password must be 128 characters or fewer.'),
});
export type AdminLoginValues = z.infer<typeof adminLoginSchema>;

export const adminChangePasswordSchema = z.object({
  username: z
    .string()
    .trim()
    .max(100, 'Username must be 100 characters or fewer.'),
  old_password: z
    .string()
    .min(8, 'Current password must be at least 8 characters.')
    .max(128, 'Current password must be 128 characters or fewer.'),
  new_password: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'New password must be 128 characters or fewer.'),
});
export type AdminChangePasswordValues = z.infer<
  typeof adminChangePasswordSchema
>;

export const billingPlanSchema = z.enum(['starter', 'pro', 'team']);
export type BillingPlan = z.infer<typeof billingPlanSchema>;

export const subscriptionStatusSchema = z.enum([
  'active',
  'canceled',
  'expired',
]);
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

export const adminUserSchema = z.object({
  id: z.string(),
  telegram_id: z.number().int().nullable().optional(),
  google_email: z.string().nullable().optional(),
  username: z.string().nullable().optional(),
  first_name: z.string(),
  last_name: z.string().nullable().optional(),
  language_code: z.string().nullable().optional(),
  photo_url: z.string().nullable().optional(),
  is_blocked: z.boolean(),
  registered_at: z.string().nullable().optional(),
  last_active_at: z.string().nullable().optional(),
  has_telegram: z.boolean(),
  has_google: z.boolean(),
  plan: billingPlanSchema,
  subscription_status: subscriptionStatusSchema,
  plan_expires_at: z.string().nullable(),
  telegram_linked: z.boolean(),
  monitors_count: z.number().int(),
  status_pages_count: z.number().int(),
});
export type AdminUser = z.infer<typeof adminUserSchema>;

export const adminOverviewSchema = z.object({
  users_total: z.number().int(),
  users_new_today: z.number().int(),
  users_blocked: z.number().int(),
  telegram_linked_users: z.number().int(),
  monitors_total: z.number().int(),
  monitors_down: z.number().int(),
  monitors_paused: z.number().int(),
  open_incidents: z.number().int(),
  status_pages_total: z.number().int(),
  status_pages_public: z.number().int(),
  active_pro_subscriptions: z.number().int(),
  active_team_subscriptions: z.number().int(),
  stars_paid_30d: z.number().int(),
  stars_refunded_30d: z.number().int(),
  payments_paid_30d: z.number().int(),
});
export type AdminOverview = z.infer<typeof adminOverviewSchema>;

export const adminOwnerSchema = z.object({
  id: z.string(),
  username: z.string().nullable().optional(),
  first_name: z.string(),
  telegram_id: z.number().int().nullable().optional(),
  google_email: z.string().nullable().optional(),
});
export type AdminOwner = z.infer<typeof adminOwnerSchema>;

export const adminPaymentSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  user_name: z.string().nullable().optional(),
  username: z.string().nullable().optional(),
  telegram_id: z.number().int().nullable().optional(),
  plan: billingPlanSchema,
  amount_stars: z.number().int(),
  currency: z.string(),
  status: z.enum(['pending', 'paid', 'failed', 'expired', 'refunded']),
  is_recurring: z.boolean(),
  is_first_recurring: z.boolean(),
  telegram_payment_charge_id: z.string().nullable().optional(),
  provider_payment_charge_id: z.string().nullable().optional(),
  subscription_expiration_date: z.string().nullable().optional(),
  paid_at: z.string().nullable().optional(),
  refunded_at: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});
export type AdminPayment = z.infer<typeof adminPaymentSchema>;

export const adminPaymentListSchema = z.object({
  items: z.array(adminPaymentSchema),
  total: z.number().int(),
});
export type AdminPaymentList = z.infer<typeof adminPaymentListSchema>;

export const adminAuditLogSchema = z.object({
  id: z.string(),
  admin_id: z.string().nullable(),
  admin_username: z.string(),
  action: z.string(),
  target_type: z.string().nullable(),
  target_id: z.string().nullable(),
  payload: z.record(z.string(), z.unknown()).nullable(),
  ip_address: z.string().nullable(),
  created_at: z.string().nullable(),
});
export type AdminAuditLog = z.infer<typeof adminAuditLogSchema>;

export const adminAuditListSchema = z.object({
  items: z.array(adminAuditLogSchema),
  total: z.number().int(),
});
export type AdminAuditList = z.infer<typeof adminAuditListSchema>;

export const adminMonitorSchema = z.object({
  id: z.string(),
  owner: adminOwnerSchema.nullable(),
  name: z.string(),
  url: z.string(),
  method: z.string(),
  expected_status: z.number().int(),
  interval_seconds: z.number().int(),
  timeout_seconds: z.number().int(),
  is_active: z.boolean(),
  status: z.enum(['pending', 'operational', 'degraded', 'down']),
  consecutive_failures: z.number().int(),
  failure_threshold: z.number().int(),
  last_status_code: z.number().int().nullable(),
  last_latency_ms: z.number().int().nullable(),
  last_error: z.string().nullable(),
  last_checked_at: z.string().nullable(),
  next_check_at: z.string(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});
export type AdminMonitor = z.infer<typeof adminMonitorSchema>;

export const adminMonitorListSchema = z.object({
  items: z.array(adminMonitorSchema),
  total: z.number().int(),
});

export const adminIncidentSchema = z.object({
  id: z.string(),
  monitor_id: z.string(),
  monitor_name: z.string().nullable(),
  owner: adminOwnerSchema.nullable(),
  title: z.string(),
  severity: z.enum(['minor', 'major', 'critical']),
  status: z.enum(['investigating', 'identified', 'monitoring', 'resolved']),
  source: z.string(),
  started_at: z.string(),
  resolved_at: z.string().nullable(),
  acknowledged_at: z.string().nullable(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});
export type AdminIncident = z.infer<typeof adminIncidentSchema>;

export const adminIncidentListSchema = z.object({
  items: z.array(adminIncidentSchema),
  total: z.number().int(),
});

export const adminStatusPageSchema = z.object({
  id: z.string(),
  owner: adminOwnerSchema.nullable(),
  slug: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  is_public: z.boolean(),
  monitor_count: z.number().int(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});
export type AdminStatusPage = z.infer<typeof adminStatusPageSchema>;

export const adminStatusPageListSchema = z.object({
  items: z.array(adminStatusPageSchema),
  total: z.number().int(),
});

export const adminSystemSchema = z.object({
  database_ok: z.boolean(),
  redis_enabled: z.boolean(),
  redis_ok: z.boolean(),
  telegram_poller_alive: z.boolean(),
  checked_at: z.string(),
});
export type AdminSystem = z.infer<typeof adminSystemSchema>;
