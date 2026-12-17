'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createBillingCheckout,
  fetchBillingPlans,
  fetchBillingStatus,
} from './api';
import type { BillingPlanId } from './schemas';

export const billingKeys = {
  all: ['billing'] as const,
  plans: () => [...billingKeys.all, 'plans'] as const,
  status: () => [...billingKeys.all, 'status'] as const,
};

export function useBillingPlans() {
  return useQuery({
    queryKey: billingKeys.plans(),
    queryFn: ({ signal }) => fetchBillingPlans(signal),
    staleTime: 5 * 60_000,
  });
}

export function useBillingStatus(refetchInterval: number | false = false) {
  return useQuery({
    queryKey: billingKeys.status(),
    queryFn: ({ signal }) => fetchBillingStatus(signal),
    refetchInterval,
  });
}

export function useCreateBillingCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (planId: BillingPlanId) => createBillingCheckout(planId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: billingKeys.status() });
    },
  });
}
