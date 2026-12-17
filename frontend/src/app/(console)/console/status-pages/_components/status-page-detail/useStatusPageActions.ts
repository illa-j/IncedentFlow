'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useDeleteStatusPage,
  useUpdateStatusPage,
} from '@/shared/features/status-pages/hooks';
import type { StatusPage } from '@/shared/features/status-pages/schemas';

export function useStatusPageActions(pageId: string, page: StatusPage) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const updateMutation = useUpdateStatusPage(pageId);
  const deleteMutation = useDeleteStatusPage();

  const openEdit = () => {
    setFeedback(null);
    setActionError(null);
    setEditOpen(true);
  };

  const handleUpdated = () => {
    setEditOpen(false);
    setFeedback('Status page updated.');
  };

  const openDelete = () => {
    setDeleteError(null);
    setDeleteOpen(true);
  };

  const handleDeleteOpenChange = (open: boolean) => {
    setDeleteOpen(open);
    if (!open) setDeleteError(null);
  };

  const handleToggleVisibility = async () => {
    setFeedback(null);
    setActionError(null);
    try {
      const nextPublic = !page.is_public;
      await updateMutation.mutateAsync({
        title: page.title,
        slug: page.slug,
        description: page.description ?? '',
        is_public: nextPublic,
      });
      setFeedback(
        nextPublic ? 'Status page published.' : 'Status page is now private.',
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to update status page visibility.',
      );
    }
  };

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(pageId);
      setDeleteOpen(false);
      router.push('/console/status-pages');
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : 'Unable to delete status page.',
      );
    }
  };

  return {
    editOpen,
    deleteOpen,
    deleteError,
    feedback,
    actionError,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    openEdit,
    setEditOpen,
    handleUpdated,
    openDelete,
    handleDeleteOpenChange,
    handleToggleVisibility,
    handleDeleteConfirm: () => void handleDelete(),
  };
}
