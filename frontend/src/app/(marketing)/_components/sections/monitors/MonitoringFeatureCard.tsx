import type { MonitoringFeature } from '../../data/monitoring';
import { Reveal } from '../../ui/Reveal';
import { cx } from '@/shared/lib/cx';

interface MonitoringFeatureCardProps {
  readonly feature: MonitoringFeature;
  readonly index: number;
}

export function MonitoringFeatureCard({
  feature,
  index,
}: MonitoringFeatureCardProps) {
  const Icon = feature.icon;
  const emerald = feature.tone === 'emerald';

  return (
    <Reveal
      delay={90 + index * 80}
      className={cx('h-full', index === 2 && 'sm:col-span-2 lg:col-span-1')}
    >
      <article className="flex h-full gap-4 rounded-2xl border border-zinc-800/80 bg-[#111114] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6">
        <span
          aria-hidden="true"
          className={cx(
            'grid h-10 w-10 shrink-0 place-items-center rounded-xl border',
            emerald
              ? 'border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300'
              : 'border-indigo-400/20 bg-indigo-400/[0.08] text-indigo-300',
          )}
        >
          <Icon size={18} strokeWidth={1.7} />
        </span>
        <div>
          <h3 className="text-[15px] font-medium tracking-[-0.01em] text-zinc-100">
            {feature.title}
          </h3>
          <p className="mt-2 text-[13.5px] leading-6 text-zinc-400">
            {feature.description}
          </p>
        </div>
      </article>
    </Reveal>
  );
}
