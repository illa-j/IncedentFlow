import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import type { IncidentSeverity, IncidentStatus } from '../schemas';

const STATUS_META: Record<
  IncidentStatus,
  { readonly label: string; readonly tone: BadgeTone }
> = {
  investigating: { label: 'Investigating', tone: 'warning' },
  identified: { label: 'Identified', tone: 'info' },
  monitoring: { label: 'Monitoring', tone: 'info' },
  resolved: { label: 'Resolved', tone: 'success' },
};

export function incidentStatusLabel(status: IncidentStatus): string {
  return STATUS_META[status].label;
}

export function IncidentStatusBadge({
  status,
}: {
  readonly status: IncidentStatus;
}) {
  const meta = STATUS_META[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

const SEVERITY_META: Record<
  IncidentSeverity,
  { readonly label: string; readonly tone: BadgeTone }
> = {
  minor: { label: 'Minor', tone: 'neutral' },
  major: { label: 'Major', tone: 'warning' },
  critical: { label: 'Critical', tone: 'danger' },
};

export function IncidentSeverityBadge({
  severity,
}: {
  readonly severity: IncidentSeverity;
}) {
  const meta = SEVERITY_META[severity];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
