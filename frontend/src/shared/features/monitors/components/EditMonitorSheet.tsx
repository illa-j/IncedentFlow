'use client';

import { Sheet } from '@/shared/components/ui/Sheet';
import type { Monitor } from '../schemas';
import { EditMonitorForm } from './EditMonitorForm';

interface EditMonitorSheetProps {
  readonly monitor: Monitor | null;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onUpdated: (monitor: Monitor) => void;
}

export function EditMonitorSheet({
  monitor,
  open,
  onOpenChange,
  onUpdated,
}: EditMonitorSheetProps) {
  if (!open || monitor === null) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <Sheet.Content>
        <Sheet.Header>
          <div className="min-w-0">
            <Sheet.Title>Edit monitor</Sheet.Title>
            <Sheet.Description>
              Update the endpoint, expectations, schedule and monitoring state.
            </Sheet.Description>
          </div>
          <Sheet.Close />
        </Sheet.Header>
        <Sheet.Body>
          <EditMonitorForm
            monitor={monitor}
            onCancel={() => onOpenChange(false)}
            onUpdated={onUpdated}
          />
        </Sheet.Body>
      </Sheet.Content>
    </Sheet>
  );
}
