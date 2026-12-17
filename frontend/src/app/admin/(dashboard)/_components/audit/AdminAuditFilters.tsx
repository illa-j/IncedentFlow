'use client';

import { memo, useRef } from 'react';
import { RefreshCw, Search } from 'lucide-react';

export interface AdminAuditFilterValues {
  readonly admin_username: string;
  readonly action: string;
  readonly target_type: string;
}

interface AdminAuditFiltersProps {
  readonly onApply: (values: AdminAuditFilterValues) => void;
}

const DEFAULT_FILTERS: AdminAuditFilterValues = {
  admin_username: '',
  action: '',
  target_type: '',
};

export const AdminAuditFilters = memo(function AdminAuditFilters({
  onApply,
}: AdminAuditFiltersProps) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      role="search"
      aria-label="Filter audit log"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onApply({
          admin_username: String(data.get('admin_username') ?? '').trim(),
          action: String(data.get('action') ?? '').trim(),
          target_type: String(data.get('target_type') ?? '').trim(),
        });
      }}
      className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-[#111114] p-4 lg:flex-row lg:items-end"
    >
      <div className="min-w-0 flex-1">
        <label
          htmlFor="admin-audit-admin"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Admin
        </label>
        <input
          id="admin-audit-admin"
          name="admin_username"
          type="search"
          defaultValue=""
          placeholder="admin username"
          className="h-10 w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        />
      </div>
      <div>
        <label
          htmlFor="admin-audit-action"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Action
        </label>
        <input
          id="admin-audit-action"
          name="action"
          type="text"
          defaultValue=""
          placeholder="payment.refunded"
          className="h-10 w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 font-mono text-[12px] text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        />
      </div>
      <div>
        <label
          htmlFor="admin-audit-target"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Target type
        </label>
        <input
          id="admin-audit-target"
          name="target_type"
          type="text"
          defaultValue=""
          placeholder="user, payment…"
          className="h-10 w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          className="btn-primary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium"
        >
          <Search aria-hidden="true" size={14} strokeWidth={2} />
          Filter
        </button>
        <button
          type="button"
          onClick={() => {
            formRef.current?.reset();
            onApply(DEFAULT_FILTERS);
          }}
          className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium"
        >
          <RefreshCw aria-hidden="true" size={13} strokeWidth={2} />
          Reset
        </button>
      </div>
    </form>
  );
});
