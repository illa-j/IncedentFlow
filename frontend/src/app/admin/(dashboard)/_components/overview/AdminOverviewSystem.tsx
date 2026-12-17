'use client';

import { useAdminSystem } from '@/shared/features/admin/hooks';
import { AdminSystemCard } from './AdminSystemCard';

export function AdminOverviewSystem() {
  const systemQuery = useAdminSystem();

  return systemQuery.data ? (
    <AdminSystemCard system={systemQuery.data} />
  ) : null;
}
