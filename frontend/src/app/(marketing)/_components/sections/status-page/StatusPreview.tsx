import { STATUS_COMPONENTS } from '../../data/status-page';
import { StatusComponentRow } from './StatusComponentRow';
import { StatusPreviewHeader } from './StatusPreviewHeader';
import { StatusPreviewIncident } from './StatusPreviewIncident';

export function StatusPreview() {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#111114] p-2 shadow-[0_50px_110px_-55px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.035)] sm:p-3">
      <div className="overflow-hidden rounded-[14px] border border-zinc-800/70 bg-[#0b0b0e]">
        <StatusPreviewHeader />

        <div className="px-4 pb-5 sm:px-7 sm:pb-7">
          <div className="mt-6">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
              Components
            </p>
            <ul className="mt-2.5 divide-y divide-zinc-800/70 border-y border-zinc-800/70">
              {STATUS_COMPONENTS.map((component) => (
                <StatusComponentRow
                  key={component.name}
                  component={component}
                />
              ))}
            </ul>
          </div>

          <StatusPreviewIncident />
        </div>
      </div>
    </div>
  );
}
