'use client';

import { memo, useRef } from 'react';
import { RefreshCw, Search } from 'lucide-react';

export interface AdminUsersFilterValues {
  readonly search: string;
  readonly blocked: 'all' | 'active' | 'blocked';
  readonly sort: 'created_at' | 'last_active_at' | 'first_name' | 'username';
  readonly order: 'asc' | 'desc';
}

interface AdminUsersFiltersProps {
  readonly onApply: (values: AdminUsersFilterValues) => void;
}

const DEFAULT_FILTERS: AdminUsersFilterValues = {
  search: '',
  blocked: 'all',
  sort: 'created_at',
  order: 'desc',
};

export const AdminUsersFilters = memo(function AdminUsersFilters({
  onApply,
}: AdminUsersFiltersProps) {
  const formRef = useRef<HTMLFormElement>(null);

  const reset = () => {
    formRef.current?.reset();
    onApply(DEFAULT_FILTERS);
  };

  return (
    <form
      ref={formRef}
      role="search"
      aria-label="Filter users"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const blockedValue = String(data.get('blocked') ?? 'all');
        const sortValue = String(data.get('sort') ?? 'created_at');
        const sort: AdminUsersFilterValues['sort'] =
          sortValue === 'last_active_at' ||
          sortValue === 'first_name' ||
          sortValue === 'username'
            ? sortValue
            : 'created_at';
        onApply({
          search: String(data.get('search') ?? '').trim(),
          blocked:
            blockedValue === 'active' || blockedValue === 'blocked'
              ? blockedValue
              : 'all',
          sort,
          order: data.get('order') === 'asc' ? 'asc' : 'desc',
        });
      }}
      className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-[#111114] p-4 lg:flex-row lg:items-end"
    >
      <div className="min-w-0 flex-1">
        <label
          htmlFor="admin-user-search"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Search users
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            size={15}
            strokeWidth={1.9}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            id="admin-user-search"
            name="search"
            type="search"
            defaultValue=""
            placeholder="Name, username, email, Telegram ID…"
            className="h-10 w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] pl-9 pr-3 text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="admin-user-blocked"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Status
        </label>
        <select
          id="admin-user-blocked"
          name="blocked"
          defaultValue="all"
          className="h-10 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        >
          <option value="all">All users</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="admin-user-sort"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Sort by
        </label>
        <select
          id="admin-user-sort"
          name="sort"
          defaultValue="created_at"
          className="h-10 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        >
          <option value="created_at">Registered</option>
          <option value="last_active_at">Last active</option>
          <option value="first_name">First name</option>
          <option value="username">Username</option>
        </select>
      </div>

      <div>
        <label
          htmlFor="admin-user-order"
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          Order
        </label>
        <select
          id="admin-user-order"
          name="order"
          defaultValue="desc"
          className="h-10 rounded-xl border border-zinc-800 bg-[#0b0b0e] px-3 text-[13px] text-zinc-100 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
        >
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first</option>
        </select>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          className="btn-primary focus-ring inline-flex h-10 items-center justify-center gap-2 rounded-[10px] px-4 text-[12.5px] font-medium"
        >
          <Search aria-hidden="true" size={14} strokeWidth={2} />
          Search
        </button>
        <button
          type="button"
          onClick={reset}
          className="btn-secondary focus-ring inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] px-3 text-[12.5px] font-medium"
        >
          <RefreshCw aria-hidden="true" size={13} strokeWidth={2} />
          Reset
        </button>
      </div>
    </form>
  );
});
