'use client';

import { Sheet } from '@/shared/components/ui/Sheet';
import { useWorkspaceStore } from '../store/workspace-store';
import { CreateMonitorForm } from './CreateMonitorForm';

export function CreateMonitorSheet() {
  const open = useWorkspaceStore((state) => state.createMonitorOpen);
  const setOpen = useWorkspaceStore((state) => state.setCreateMonitorOpen);

  if (!open) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Sheet.Content>
        <Sheet.Header>
          <div className="min-w-0">
            <Sheet.Title>Add monitor</Sheet.Title>
            <Sheet.Description>
              We queue the first HTTP check as soon as the monitor is created.
            </Sheet.Description>
          </div>
          <Sheet.Close />
        </Sheet.Header>
        <Sheet.Body>
          <CreateMonitorForm onClose={() => setOpen(false)} />
        </Sheet.Body>
      </Sheet.Content>
    </Sheet>
  );
}
