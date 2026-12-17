'use client';

import { memo, useRef } from 'react';
import { RefreshCw, Search } from 'lucide-react';

export interface AdminPaymentsFilterValues {
  readonly search: string;
  readonly status: string;
  readonly plan: string;
}

interface AdminPaymentsFiltersProps {
  readonly onApply: (values: AdminPaymentsFilterValues) => void;
}

const DEFAULT_FILTERS: AdminPaymentsFilterValues = {
  search: '',
  status: '',
  plan: '',
};

export const AdminPaymentsFilters = memo(function AdminPaymentsFilters({
  onApply,
}: AdminPaymentsFiltersProps) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      role="search"
      aria-label="Filter payments"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        onApply({
          search: String(data.get('search') ?? '').trim(),
          status: String(data.get('status') ?? ''),
          plan: String(data.get('plan') ?? ''),
        });
      }}
      className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-[#111114] p-4 lg:flex-row lg:items-end"
    >
      <div className="min-w-0 flex-1">
        <label
          htmlFor="admin-payment-search"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Search payments
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            size={15}
            strokeWidth={1.9}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            id="admin-payment-search"
            name="search"
            type="search"
            defaultValue=""
            placeholder="User, charge ID, invoice payload…"
            className="h-10 w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] pl-9 pr-3 text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
          />
        </div>
      </div>
      <div>
        <label
          htmlFor="admin-payment-status"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Status
        </label>
        <select
          id="admin-payment-status"
          name="status"
          defaultValue=""
          className="h-10 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
          <option value="expired">Expired</option>
        </select>
      </div>
      <div>
        <label
          htmlFor="admin-payment-plan"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Plan
        </label>
        <select
          id="admin-payment-plan"
          name="plan"
          defaultValue=""
          className="h-10 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        >
          <option value="">All plans</option>
          <option value="pro">Pro</option>
          <option value="team">Team</option>
        </select>
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          className="btn-primary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium"
        >
          <Search aria-hidden="true" size={14} strokeWidth={2} />
          Apply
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
