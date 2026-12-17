import { CircleAlert } from 'lucide-react';

export function BillingErrorAlert({ message }: { readonly message: string }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-4 py-3 text-[12.5px] leading-5 text-rose-200"
    >
      <CircleAlert
        aria-hidden="true"
        size={15}
        strokeWidth={2}
        className="mt-0.5 shrink-0"
      />
      {message}
    </p>
  );
}
