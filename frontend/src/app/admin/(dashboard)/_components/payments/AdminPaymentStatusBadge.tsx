import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import type { AdminPayment } from '@/shared/features/admin/schemas';

function tone(status: AdminPayment['status']): BadgeTone {
  if (status === 'paid') return 'success';
  if (status === 'pending') return 'warning';
  if (status === 'refunded') return 'neutral';
  return 'danger';
}

export function AdminPaymentStatusBadge({
  status,
}: {
  readonly status: AdminPayment['status'];
}) {
  return <Badge tone={tone(status)}>{status}</Badge>;
}
