'use client';

import { useAdminAudit } from '@/shared/features/admin/hooks';
import type { AdminAuditLog } from '@/shared/features/admin/schemas';
import { AdminRecentAudit } from './AdminRecentAudit';

const EMPTY_AUDIT: readonly AdminAuditLog[] = [];

export function AdminOverviewRecentAudit() {
  const auditQuery = useAdminAudit({ limit: 5 });

  return <AdminRecentAudit entries={auditQuery.data?.items ?? EMPTY_AUDIT} />;
}
