'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useDeleteMonitor,
  useTriggerMonitorCheck,
  useUpdateMonitor,
} from '@/shared/features/monitors/hooks';
import type { Monitor } from '@/shared/features/monitors/schemas';

export function useMonitorActions(monitorId: string, monitor: Monitor) {
  const router = useRouter();
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const updateMutation = useUpdateMonitor(monitorId);
  const deleteMutation = useDeleteMonitor();
  const checkMutation = useTriggerMonitorCheck(monitorId);

  const openEdit = () => {
    setActionMessage(null);
    setActionError(null);
    setEditOpen(true);
  };

  const handleUpdated = () => {
    setEditOpen(false);
    setActionMessage('Monitor updated.');
  };

  const openDelete = () => {
    setDeleteError(null);
    setDeleteOpen(true);
  };

  const handleDeleteOpenChange = (open: boolean) => {
    setDeleteOpen(open);
    if (!open) setDeleteError(null);
  };

  const handleToggleActive = async () => {
    setActionMessage(null);
    setActionError(null);
    try {
      const wasActive = monitor.is_active;
      await updateMutation.mutateAsync({ is_active: !wasActive });
      setActionMessage(
        wasActive ? 'Monitoring paused.' : 'Monitoring resumed.',
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to update monitor.',
      );
    }
  };

  const handleTriggerCheck = async () => {
    setActionMessage(null);
    setActionError(null);
    try {
      await checkMutation.mutateAsync();
      setActionMessage(
        'Check queued. The worker picks it up within about 10 seconds.',
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Unable to queue a check.',
      );
    }
  };

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(monitorId);
      setDeleteOpen(false);
      router.push('/console');
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : 'Unable to delete monitor.',
      );
    }
  };

  return {
    actionMessage,
    actionError,
    editOpen,
    deleteOpen,
    deleteError,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isChecking: checkMutation.isPending,
    openEdit,
    setEditOpen,
    handleUpdated,
    openDelete,
    handleDeleteOpenChange,
    handleToggleActive,
    handleTriggerCheck,
    handleDeleteConfirm: () => void handleDelete(),
  };
}
