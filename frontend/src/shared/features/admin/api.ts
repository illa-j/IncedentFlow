import { apiRequest, ApiError } from '@/shared/lib/api-client';
import {
  adminAuditListSchema,
  adminIncidentListSchema,
  adminMonitorListSchema,
  adminOverviewSchema,
  adminPaymentListSchema,
  adminPaymentSchema,
  adminSchema,
  adminStatusPageListSchema,
  adminSystemSchema,
  adminUserSchema,
  type Admin,
  type AdminAuditList,
  type AdminIncident,
  type AdminLoginValues,
  type AdminMonitor,
  type AdminOverview,
  type AdminPayment,
  type AdminPaymentList,
  type AdminStatusPage,
  type AdminSystem,
  type AdminUser,
  type BillingPlan,
} from './schemas';

async function adminRequest<T>(
  path: string,
  options: Parameters<typeof apiRequest>[1] = {},
): Promise<T> {
  try {
    return await apiRequest<T>(path, options);
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 401 &&
      path !== '/admin/login/' &&
      path !== '/admin/refresh/'
    ) {
      try {
        await apiRequest<void>('/admin/refresh/', { method: 'POST' });
        return await apiRequest<T>(path, options);
      } catch (refreshError) {
        if (typeof window !== 'undefined') {
          const loginUrl = new URL('/admin/login', window.location.origin);
          window.location.assign(loginUrl.toString());
        }
        throw refreshError;
      }
    }
    throw error;
  }
}

function buildQuery(
  params: Record<string, string | number | boolean | null | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export async function loginAdmin(values: AdminLoginValues): Promise<void> {
  await apiRequest<void>('/admin/login/', {
    method: 'POST',
    body: values,
  });
}

export async function logoutAdmin(): Promise<void> {
  await apiRequest<void>('/admin/logout/', { method: 'POST' });
}

export async function fetchAdminMe(): Promise<Admin> {
  return adminSchema.parse(await adminRequest<unknown>('/admin/me'));
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  return adminOverviewSchema.parse(
    await adminRequest<unknown>('/admin/overview'),
  );
}

export async function fetchAdminSystem(): Promise<AdminSystem> {
  return adminSystemSchema.parse(await adminRequest<unknown>('/admin/system'));
}

export interface AdminUserFilters {
  readonly skip?: number;
  readonly limit?: number;
  readonly search?: string;
  readonly language_code?: string;
  readonly is_blocked?: boolean | null;
  readonly sort_by?: string;
  readonly sort_order?: string;
}

export async function fetchAdminUsers(
  filters: AdminUserFilters,
): Promise<{ items: AdminUser[]; total: number }> {
  const query = buildQuery({
    skip: filters.skip ?? 0,
    limit: filters.limit ?? 100,
    search: filters.search,
    language_code: filters.language_code,
    is_blocked: filters.is_blocked,
    sort_by: filters.sort_by,
    sort_order: filters.sort_order,
  });
  const countQuery = buildQuery({
    search: filters.search,
    language_code: filters.language_code,
    is_blocked: filters.is_blocked,
  });
  const [items, count] = await Promise.all([
    adminRequest<unknown>(`/admin/users/${query}`),
    adminRequest<unknown>(`/admin/users/count${countQuery}`),
  ]);
  return {
    items: adminUserSchema.array().parse(items),
    total: Number((count as { total?: unknown })?.total ?? 0),
  };
}

export async function fetchAdminUser(id: string): Promise<AdminUser> {
  return adminUserSchema.parse(
    await adminRequest<unknown>(`/admin/users/${encodeURIComponent(id)}`),
  );
}

export async function fetchAdminUserPayments(
  id: string,
): Promise<AdminPaymentList> {
  return adminPaymentListSchema.parse(
    await adminRequest<unknown>(
      `/admin/users/${encodeURIComponent(id)}/payments`,
    ),
  );
}

export async function updateAdminUser(
  id: string,
  payload: Record<string, unknown>,
): Promise<AdminUser> {
  return adminUserSchema.parse(
    await adminRequest<unknown>(`/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    }),
  );
}

export async function deleteAdminUser(id: string): Promise<void> {
  await adminRequest<void>(`/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface AdminPaymentFilters {
  readonly skip?: number;
  readonly limit?: number;
  readonly status?: string;
  readonly plan?: BillingPlan | '';
  readonly user_id?: string;
  readonly search?: string;
  readonly date_from?: string;
  readonly date_to?: string;
}

export async function fetchAdminPayments(
  filters: AdminPaymentFilters,
): Promise<AdminPaymentList> {
  const query = buildQuery({
    skip: filters.skip ?? 0,
    limit: filters.limit ?? 100,
    status: filters.status,
    plan: filters.plan,
    user_id: filters.user_id,
    search: filters.search,
    date_from: filters.date_from,
    date_to: filters.date_to,
  });
  return adminPaymentListSchema.parse(
    await adminRequest<unknown>(`/admin/payments${query}`),
  );
}

export async function fetchAdminPayment(id: string): Promise<AdminPayment> {
  return adminPaymentSchema.parse(
    await adminRequest<unknown>(`/admin/payments/${encodeURIComponent(id)}`),
  );
}

export async function refundAdminPayment(
  paymentId: string,
  reason: string,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/admin/billing/refund', {
    method: 'POST',
    body: { payment_id: paymentId, reason },
  });
}

export interface AdminAuditFilters {
  readonly skip?: number;
  readonly limit?: number;
  readonly admin_username?: string;
  readonly action?: string;
  readonly target_type?: string;
  readonly target_id?: string;
  readonly date_from?: string;
  readonly date_to?: string;
}

export async function fetchAdminAudit(
  filters: AdminAuditFilters,
): Promise<AdminAuditList> {
  const query = buildQuery({
    skip: filters.skip ?? 0,
    limit: filters.limit ?? 100,
    admin_username: filters.admin_username,
    action: filters.action,
    target_type: filters.target_type,
    target_id: filters.target_id,
    date_from: filters.date_from,
    date_to: filters.date_to,
  });
  return adminAuditListSchema.parse(
    await adminRequest<unknown>(`/admin/audit${query}`),
  );
}

export async function fetchAdminAdmins(): Promise<Admin[]> {
  return adminSchema.array().parse(await adminRequest<unknown>('/admin/'));
}

export async function createAdmin(values: AdminLoginValues): Promise<Admin> {
  return adminSchema.parse(
    await adminRequest<unknown>('/admin/', {
      method: 'POST',
      body: values,
    }),
  );
}

export async function deleteAdmin(id: string): Promise<void> {
  await adminRequest<void>(`/admin/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function changeAdminPassword(values: {
  readonly username?: string;
  readonly old_password: string;
  readonly new_password: string;
}): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/admin/change-password/', {
    method: 'PATCH',
    body: values,
  });
}

export async function fetchAdminMonitors(params: {
  readonly skip?: number;
  readonly limit?: number;
  readonly status?: string;
  readonly search?: string;
}): Promise<{ items: AdminMonitor[]; total: number }> {
  const query = buildQuery({
    skip: params.skip ?? 0,
    limit: params.limit ?? 100,
    status: params.status,
    search: params.search,
  });
  return adminMonitorListSchema.parse(
    await adminRequest<unknown>(`/admin/monitors${query}`),
  );
}

export async function fetchAdminIncidents(params: {
  readonly skip?: number;
  readonly limit?: number;
  readonly status?: string;
  readonly severity?: string;
  readonly search?: string;
}): Promise<{ items: AdminIncident[]; total: number }> {
  const query = buildQuery({
    skip: params.skip ?? 0,
    limit: params.limit ?? 100,
    status: params.status,
    severity: params.severity,
    search: params.search,
  });
  return adminIncidentListSchema.parse(
    await adminRequest<unknown>(`/admin/incidents${query}`),
  );
}

export async function fetchAdminStatusPages(params: {
  readonly skip?: number;
  readonly limit?: number;
  readonly is_public?: boolean | null;
  readonly search?: string;
}): Promise<{ items: AdminStatusPage[]; total: number }> {
  const query = buildQuery({
    skip: params.skip ?? 0,
    limit: params.limit ?? 100,
    is_public: params.is_public,
    search: params.search,
  });
  return adminStatusPageListSchema.parse(
    await adminRequest<unknown>(`/admin/status-pages${query}`),
  );
}
