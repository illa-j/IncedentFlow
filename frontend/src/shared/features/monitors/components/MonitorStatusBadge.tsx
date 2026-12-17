import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import type { MonitorStatus } from '../schemas';

const STATUS_META: Record<
  MonitorStatus,
  { readonly label: string; readonly tone: BadgeTone }
> = {
  pending: { label: 'Pending', tone: 'neutral' },
  operational: { label: 'Operational', tone: 'success' },
  degraded: { label: 'Degraded', tone: 'warning' },
  down: { label: 'Down', tone: 'danger' },
};

export function MonitorStatusBadge({
  status,
}: {
  readonly status: MonitorStatus;
}) {
  const meta = STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
