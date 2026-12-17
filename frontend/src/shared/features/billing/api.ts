import { apiRequest } from '@/shared/lib/api-client';
import {
  billingCheckoutResponseSchema,
  billingPlanSchema,
  billingStatusSchema,
  type BillingCheckoutResponse,
  type BillingPlan,
  type BillingPlanId,
  type BillingStatus,
} from './schemas';

export async function fetchBillingPlans(
  signal?: AbortSignal,
): Promise<BillingPlan[]> {
  const data = await apiRequest<unknown>('/billing/plans', { signal });
  return billingPlanSchema.array().parse(data);
}

export async function fetchBillingStatus(
  signal?: AbortSignal,
): Promise<BillingStatus> {
  const data = await apiRequest<unknown>('/billing/me', { signal });
  return billingStatusSchema.parse(data);
}

export async function createBillingCheckout(
  planId: BillingPlanId,
): Promise<BillingCheckoutResponse> {
  const data = await apiRequest<unknown>('/billing/checkout', {
    method: 'POST',
    body: { plan_id: planId },
  });
  return billingCheckoutResponseSchema.parse(data);
}
