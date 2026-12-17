'use client';

import { useCallback, useState } from 'react';
import { AdminNotice } from '../../../_components/AdminNotice';
import { AdminPageHeader } from '../../../_components/AdminPageHeader';
import { useAdminSession } from '@/shared/features/admin/context';
import { useDeleteAdmin } from '@/shared/features/admin/hooks';
import type { Admin } from '@/shared/features/admin/schemas';
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle';
import { AdminAdminsContent } from './AdminAdminsContent';
import { AdminDeleteAdminSheet } from './AdminDeleteAdminSheet';

export function AdminAdminsView() {
  useDocumentTitle('Admin administrators — IncidentFlow');
  const currentAdmin = useAdminSession();
  const deleteMutation = useDeleteAdmin();
  const [deleteTarget, setDeleteTarget] = useState<Admin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleDeleteOpen = useCallback((admin: Admin) => {
    setError(null);
    setDeleteTarget(admin);
  }, []);

  const closeDeleteSheet = useCallback(() => {
    setError(null);
    setDeleteTarget(null);
  }, []);

  if (!currentAdmin.is_owner) {
    return (
      <div>
        <AdminPageHeader
          title="Administrators"
          description="Owner-only management of admin accounts."
        />
        <p className="mt-6 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-4 text-[13px] text-amber-200">
          Owner access is required to manage administrators.
        </p>
      </div>
    );
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setNotice(`Administrator ${deleteTarget.username} deleted.`);
      setDeleteTarget(null);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : 'Unable to delete admin.',
      );
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Administrators"
        description="Owner-only management of admin accounts and passwords."
      />
      {notice ? (
        <AdminNotice tone="success" message={notice} className="mt-5" />
      ) : null}
      <div className="mt-6 space-y-6">
        <AdminAdminsContent
          currentAdmin={currentAdmin}
          onDelete={handleDeleteOpen}
        />
      </div>

      {deleteTarget ? (
        <AdminDeleteAdminSheet
          admin={deleteTarget}
          pending={deleteMutation.isPending}
          error={error}
          onClose={closeDeleteSheet}
          onConfirm={() => void confirmDelete()}
        />
      ) : null}
    </div>
  );
}
