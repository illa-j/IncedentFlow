import type { StatusComponent } from '../../data/status-page';
import { cx } from '@/shared/lib/cx';

export function StatusComponentRow({
  component,
}: {
  readonly component: StatusComponent;
}) {
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5 py-3.5 sm:grid-cols-[7.5rem_1fr_auto]">
      <p className="text-[12.5px] font-medium tracking-[-0.01em] text-zinc-200 sm:col-start-1 sm:row-start-1">
        {component.name}
      </p>
      <div
        aria-hidden="true"
        className="col-span-2 row-start-2 flex h-3.5 items-stretch gap-[2px] sm:col-span-1 sm:col-start-2 sm:row-start-1"
      >
        {component.bars.map((state, index) => (
          <span
            key={index}
            className={cx(
              'flex-1 rounded-[2px]',
              state === 'ok' ? 'bg-emerald-400/75' : 'bg-rose-400/85',
            )}
          />
        ))}
      </div>
      <span className="inline-flex items-center gap-1.5 justify-self-end font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-emerald-300 sm:col-start-3 sm:row-start-1">
        <span
          aria-hidden="true"
          className="h-1 w-1 rounded-full bg-emerald-400"
        />
        Operational
      </span>
    </li>
  );
}
