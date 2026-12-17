import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { formatDateTime } from '@/shared/lib/format';
import type { BillingStatus } from '../schemas';
import { CurrentPlanStat } from './CurrentPlanStat';

interface CurrentPlanStatsProps {
  readonly status: BillingStatus;
  readonly planName: string;
}

export function CurrentPlanStats({ status, planName }: CurrentPlanStatsProps) {
  return (
    <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <CurrentPlanStat label="Plan">
        <span className="text-[14px] font-medium text-zinc-100">
          {planName}
        </span>
      </CurrentPlanStat>
      <CurrentPlanStat
        label={status.status === 'expired' ? 'Expired' : 'Active until'}
      >
        <span className="font-mono text-[11.5px]">
          {status.expires_at ? formatDateTime(status.expires_at) : 'No expiry'}
        </span>
      </CurrentPlanStat>
      <CurrentPlanStat label="Included limits">
        {status.limits.max_monitors} monitors · {status.limits.max_status_pages}{' '}
        status pages
      </CurrentPlanStat>
      <CurrentPlanStat label="Telegram">
        {status.telegram_ready ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 aria-hidden="true" size={13} strokeWidth={2} />
            Connected
          </span>
        ) : (
          <Link
            href="/console/settings"
            className="focus-ring rounded-sm font-medium text-indigo-300 hover:text-indigo-200"
          >
            Connect Telegram to pay
          </Link>
        )}
      </CurrentPlanStat>
    </dl>
  );
}
