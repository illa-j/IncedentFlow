import { z } from 'zod';

export const billingPlanIdSchema = z.enum(['starter', 'pro', 'team']);
export type BillingPlanId = z.infer<typeof billingPlanIdSchema>;

export const planLimitsSchema = z.object({
  max_monitors: z.number().int().nonnegative(),
  max_status_pages: z.number().int().nonnegative(),
});
export type PlanLimits = z.infer<typeof planLimitsSchema>;

export const billingPlanSchema = z.object({
  id: billingPlanIdSchema,
  name: z.string(),
  stars_price: z.number().int().nonnegative(),
  duration_days: z.number().int().nonnegative(),
  features: z.array(z.string()),
  limits: planLimitsSchema,
});
export type BillingPlan = z.infer<typeof billingPlanSchema>;

export const billingSubscriptionStatusSchema = z.enum([
  'active',
  'canceled',
  'expired',
]);
export type BillingSubscriptionStatus = z.infer<
  typeof billingSubscriptionStatusSchema
>;

export const billingStatusSchema = z.object({
  plan: billingPlanIdSchema,
  status: billingSubscriptionStatusSchema,
  expires_at: z.string().nullable(),
  auto_renew: z.boolean(),
  telegram_ready: z.boolean(),
  limits: planLimitsSchema,
});
export type BillingStatus = z.infer<typeof billingStatusSchema>;

export const billingCheckoutResponseSchema = z.object({
  payment_id: z.string().min(1),
  invoice_url: z.string().url(),
  amount_stars: z.number().int().positive(),
  currency: z.string(),
});
export type BillingCheckoutResponse = z.infer<
  typeof billingCheckoutResponseSchema
>;
