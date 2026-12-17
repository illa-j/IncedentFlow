import type { ReactNode } from 'react';

export function AdminTableFrame({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <div
      className="overflow-x-auto rounded-2xl border border-zinc-800/80 bg-[#111114]"
      tabIndex={0}
    >
      {children}
    </div>
  );
}
