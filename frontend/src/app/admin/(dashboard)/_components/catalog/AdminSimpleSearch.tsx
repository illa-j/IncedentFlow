'use client';

import { memo, useRef } from 'react';
import { RefreshCw, Search } from 'lucide-react';

interface AdminSimpleSearchProps {
  readonly id: string;
  readonly label: string;
  readonly placeholder: string;
  readonly initialValue?: string;
  readonly onSearch: (value: string) => void;
}

export const AdminSimpleSearch = memo(function AdminSimpleSearch({
  id,
  label,
  placeholder,
  initialValue = '',
  onSearch,
}: AdminSimpleSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <form
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch((inputRef.current?.value ?? '').trim());
      }}
      className="flex flex-col gap-3 rounded-2xl border border-zinc-800/80 bg-[#111114] p-4 sm:flex-row sm:items-end"
    >
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="mb-1.5 block text-[12px] font-medium text-zinc-200"
        >
          {label}
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            size={15}
            strokeWidth={1.9}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            ref={inputRef}
            id={id}
            type="search"
            defaultValue={initialValue}
            placeholder={placeholder}
            className="h-10 w-full rounded-xl border border-zinc-800 bg-[#0b0b0e] pl-9 pr-3 text-[13px] text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400/70 focus:outline-none focus:ring-2 focus:ring-indigo-400/25"
          />
        </div>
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
          onClick={() => {
            if (inputRef.current) inputRef.current.value = '';
            onSearch('');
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
