'use client';

import { Sheet } from '@/shared/components/ui/Sheet';
import type { StatusPage } from '../schemas';
import { StatusPageForm } from './StatusPageForm';

interface StatusPageFormSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly page?: StatusPage | null;
  readonly onSaved?: (page: StatusPage) => void;
}

export function StatusPageFormSheet({
  open,
  onOpenChange,
  page,
  onSaved,
}: StatusPageFormSheetProps) {
  if (!open) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content>
        <Sheet.Header>
          <div className="min-w-0">
            <Sheet.Title>
              {page ? 'Edit status page' : 'Create status page'}
            </Sheet.Title>
            <Sheet.Description>
              {page
                ? 'Update the title, public URL, description and visibility.'
                : 'Group monitors into a public or private status page.'}
            </Sheet.Description>
          </div>
          <Sheet.Close />
        </Sheet.Header>
        <Sheet.Body>
          <StatusPageForm
            page={page ?? undefined}
            onCancel={() => onOpenChange(false)}
            onSaved={(saved) => {
              onOpenChange(false);
              onSaved?.(saved);
            }}
          />
        </Sheet.Body>
      </Sheet.Content>
    </Sheet>
  );
}
