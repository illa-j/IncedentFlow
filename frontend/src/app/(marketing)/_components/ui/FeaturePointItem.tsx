import type { LucideIcon } from 'lucide-react';
import { cx } from '@/shared/lib/cx';
import { Reveal } from './Reveal';

export interface FeaturePoint {
  readonly icon: LucideIcon;
  readonly tone: 'indigo' | 'emerald';
  readonly title: string;
  readonly description: string;
}

interface FeaturePointItemProps {
  readonly point: FeaturePoint;
  readonly index: number;
}

export function FeaturePointItem({ point, index }: FeaturePointItemProps) {
  const Icon = point.icon;
  const emerald = point.tone === 'emerald';

  return (
    <li>
      <Reveal delay={100 + index * 80} className="flex gap-4">
        <span
          aria-hidden="true"
          className={cx(
            'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border',
            emerald
              ? 'border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300'
              : 'border-indigo-400/20 bg-indigo-400/[0.08] text-indigo-300',
          )}
        >
          <Icon size={16} strokeWidth={1.7} />
        </span>
        <div>
          <h3 className="text-[14.5px] font-medium tracking-[-0.01em] text-zinc-100">
            {point.title}
          </h3>
          <p className="mt-1.5 text-[13.5px] leading-6 text-zinc-400">
            {point.description}
          </p>
        </div>
      </Reveal>
    </li>
  );
}
