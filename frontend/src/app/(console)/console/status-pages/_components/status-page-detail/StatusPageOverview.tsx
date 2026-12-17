'use client';

import { memo } from 'react';
import { DeleteStatusPageSheet } from '@/shared/features/status-pages/components/DeleteStatusPageSheet';
import { StatusPageFormSheet } from '@/shared/features/status-pages/components/StatusPageFormSheet';
import type { StatusPage } from '@/shared/features/status-pages/schemas';
import { StatusPageDetailsCard } from './StatusPageDetailsCard';
import { StatusPageHeader } from './StatusPageHeader';
import { useStatusPageActions } from './useStatusPageActions';

export const StatusPageOverview = memo(function StatusPageOverview({
  page,
}: {
  readonly page: StatusPage;
}) {
  const actions = useStatusPageActions(page.id, page);

  return (
    <div className="space-y-8">
      <StatusPageHeader
        page={page}
        isUpdating={actions.isUpdating}
        feedback={actions.feedback}
        actionError={actions.actionError}
        onEdit={actions.openEdit}
        onToggleVisibility={() => void actions.handleToggleVisibility()}
        onDelete={actions.openDelete}
      />

      <StatusPageDetailsCard page={page} />

      <StatusPageFormSheet
        open={actions.editOpen}
        onOpenChange={actions.setEditOpen}
        page={page}
        onSaved={actions.handleUpdated}
      />
      <DeleteStatusPageSheet
        page={page}
        open={actions.deleteOpen}
        onOpenChange={actions.handleDeleteOpenChange}
        onConfirm={actions.handleDeleteConfirm}
        pending={actions.isDeleting}
        error={actions.deleteError}
      />
    </div>
  );
});
