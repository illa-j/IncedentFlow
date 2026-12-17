'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  changeAdminPassword,
  createAdmin,
  deleteAdmin,
  deleteAdminUser,
  fetchAdminAdmins,
  fetchAdminAudit,
  fetchAdminIncidents,
  fetchAdminMonitors,
  fetchAdminOverview,
  fetchAdminPayment,
  fetchAdminPayments,
  fetchAdminStatusPages,
  fetchAdminSystem,
  fetchAdminUser,
  fetchAdminUserPayments,
  fetchAdminUsers,
  fetchAdminMe,
  loginAdmin,
  logoutAdmin,
  refundAdminPayment,
  updateAdminUser,
  type AdminAuditFilters,
  type AdminPaymentFilters,
  type AdminUserFilters,
} from './api';
import type {
  Admin,
  AdminLoginValues,
  AdminPaymentList,
  AdminUser,
} from './schemas';

export const adminKeys = {
  all: ['admin'] as const,
  me: () => [...adminKeys.all, 'me'] as const,
  overview: () => [...adminKeys.all, 'overview'] as const,
  system: () => [...adminKeys.all, 'system'] as const,
  users: () => [...adminKeys.all, 'users'] as const,
  usersLists: () => [...adminKeys.users(), 'list'] as const,
  usersList: (filters: AdminUserFilters) =>
    [...adminKeys.usersLists(), filters] as const,
  user: (id: string) => [...adminKeys.users(), 'detail', id] as const,
  userPayments: (id: string) => [...adminKeys.users(), 'payments', id] as const,
  payments: () => [...adminKeys.all, 'payments'] as const,
  paymentsList: (filters: AdminPaymentFilters) =>
    [...adminKeys.payments(), 'list', filters] as const,
  payment: (id: string) => [...adminKeys.payments(), 'detail', id] as const,
  audit: (filters: AdminAuditFilters) =>
    [...adminKeys.all, 'audit', filters] as const,
  admins: () => [...adminKeys.all, 'admins'] as const,
  monitors: (params: Record<string, unknown>) =>
    [...adminKeys.all, 'monitors', params] as const,
  incidents: (params: Record<string, unknown>) =>
    [...adminKeys.all, 'incidents', params] as const,
  statusPages: (params: Record<string, unknown>) =>
    [...adminKeys.all, 'status-pages', params] as const,
};

export function useAdminMe(initialData?: Admin) {
  return useQuery({
    queryKey: adminKeys.me(),
    queryFn: fetchAdminMe,
    initialData,
    staleTime: 60_000,
  });
}

export function useAdminLogin() {
  return useMutation({
    mutationFn: (values: AdminLoginValues) => loginAdmin(values),
  });
}

export function useAdminLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logoutAdmin,
    onSuccess: () => {
      queryClient.clear();
    },
  });
}

export function useAdminOverview() {
  return useQuery({
    queryKey: adminKeys.overview(),
    queryFn: fetchAdminOverview,
    refetchInterval: 30_000,
    // The overview polls every 30s; only re-render when data or error state
    // actually changes, not when isFetching flips for a background refetch.
    notifyOnChangeProps: ['data', 'error', 'isPending', 'isError'],
  });
}

export function useAdminSystem() {
  return useQuery({
    queryKey: adminKeys.system(),
    queryFn: fetchAdminSystem,
  });
}

export function useAdminUsers(filters: AdminUserFilters) {
  return useQuery({
    queryKey: adminKeys.usersList(filters),
    queryFn: () => fetchAdminUsers(filters),
    notifyOnChangeProps: ['data', 'error', 'isPending', 'isError'],
  });
}

export function useAdminUser(id: string) {
  return useQuery({
    queryKey: adminKeys.user(id),
    queryFn: () => fetchAdminUser(id),
    enabled: Boolean(id),
  });
}

export function useAdminUserPayments(id: string) {
  return useQuery({
    queryKey: adminKeys.userPayments(id),
    queryFn: () => fetchAdminUserPayments(id),
    enabled: Boolean(id),
  });
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      readonly id: string;
      readonly payload: Record<string, unknown>;
    }) => updateAdminUser(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminUser>(adminKeys.user(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersLists() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.overview() });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] });
    },
  });
}

export function useDeleteAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAdminUser(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: adminKeys.user(id) });
      void queryClient.invalidateQueries({ queryKey: adminKeys.users() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.overview() });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] });
    },
  });
}

export function useAdminPayments(filters: AdminPaymentFilters) {
  return useQuery({
    queryKey: adminKeys.paymentsList(filters),
    queryFn: () => fetchAdminPayments(filters),
    notifyOnChangeProps: ['data', 'error', 'isPending', 'isError'],
  });
}

export function useAdminPayment(id: string) {
  return useQuery({
    queryKey: adminKeys.payment(id),
    queryFn: () => fetchAdminPayment(id),
    enabled: Boolean(id),
  });
}

export function useRefundAdminPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      paymentId,
      reason,
    }: {
      readonly paymentId: string;
      readonly reason: string;
    }) => refundAdminPayment(paymentId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.payments() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.users() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.overview() });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] });
    },
  });
}

export function useAdminAudit(filters: AdminAuditFilters) {
  return useQuery({
    queryKey: adminKeys.audit(filters),
    queryFn: () => fetchAdminAudit(filters),
    notifyOnChangeProps: ['data', 'error', 'isPending', 'isError'],
  });
}

export function useAdminAdmins() {
  return useQuery({
    queryKey: adminKeys.admins(),
    queryFn: fetchAdminAdmins,
    notifyOnChangeProps: ['data', 'error', 'isPending', 'isError'],
  });
}

export function useCreateAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: AdminLoginValues) => createAdmin(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.admins() });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] });
    },
  });
}

export function useDeleteAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAdmin(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.admins() });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] });
    },
  });
}

export function useChangeAdminPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: {
      readonly username?: string;
      readonly old_password: string;
      readonly new_password: string;
    }) => changeAdminPassword(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] });
    },
  });
}

export function useAdminMonitors(params: {
  readonly skip?: number;
  readonly limit?: number;
  readonly status?: string;
  readonly search?: string;
}) {
  return useQuery({
    queryKey: adminKeys.monitors(params),
    queryFn: () => fetchAdminMonitors(params),
    notifyOnChangeProps: ['data', 'error', 'isPending', 'isError'],
  });
}

export function useAdminIncidents(params: {
  readonly skip?: number;
  readonly limit?: number;
  readonly status?: string;
  readonly severity?: string;
  readonly search?: string;
}) {
  return useQuery({
    queryKey: adminKeys.incidents(params),
    queryFn: () => fetchAdminIncidents(params),
    notifyOnChangeProps: ['data', 'error', 'isPending', 'isError'],
  });
}

export function useAdminStatusPages(params: {
  readonly skip?: number;
  readonly limit?: number;
  readonly is_public?: boolean | null;
  readonly search?: string;
}) {
  return useQuery({
    queryKey: adminKeys.statusPages(params),
    queryFn: () => fetchAdminStatusPages(params),
    notifyOnChangeProps: ['data', 'error', 'isPending', 'isError'],
  });
}

export type { AdminPaymentList };
