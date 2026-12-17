'use client';

import { memo } from 'react';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { useAdminAdmins } from '@/shared/features/admin/hooks';
import type { Admin } from '@/shared/features/admin/schemas';
import { AdminListSkeleton } from '../../../_components/AdminListSkeleton';
import { AdminAdminsList } from './AdminAdminsList';
import { AdminChangePasswordForm } from './AdminChangePasswordForm';
import { AdminCreateForm } from './AdminCreateForm';

const EMPTY_ADMINS: readonly Admin[] = [];

interface AdminAdminsContentProps {
  readonly currentAdmin: Admin;
  readonly onDelete: (admin: Admin) => void;
}

export const AdminAdminsContent = memo(function AdminAdminsContent({
  currentAdmin,
  onDelete,
}: AdminAdminsContentProps) {
  const query = useAdminAdmins();

  if (query.isPending) {
    return (
      <AdminListSkeleton label="Loading administrators…" variant="cards" />
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load administrators"
        message={
          query.error instanceof Error
            ? query.error.message
            : 'Unable to load admin list.'
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <>
      <AdminAdminsList
        admins={query.data ?? EMPTY_ADMINS}
        currentAdmin={currentAdmin}
        onDelete={onDelete}
      />
      <AdminCreateForm />
      <AdminChangePasswordForm />
    </>
  );
});
