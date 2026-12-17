import { CheckCircle2 } from 'lucide-react';

export function BillingNotice({ message }: { readonly message: string }) {
  return (
    <p
      role="status"
      className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] px-4 py-3 text-[12.5px] leading-5 text-emerald-200"
    >
      <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2} />
      {message}
    </p>
  );
}
