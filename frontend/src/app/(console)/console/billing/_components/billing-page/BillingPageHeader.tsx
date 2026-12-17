export function BillingPageHeader() {
  return (
    <div>
      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-indigo-300">
        Console
      </p>
      <h1 className="mt-3 text-balance text-[clamp(2rem,3vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-zinc-50">
        Billing
      </h1>
      <p className="mt-2 max-w-2xl text-pretty text-[14px] leading-6 text-zinc-400">
        Upgrade your IncidentFlow plan with Telegram Stars. Payments are
        processed inside Telegram and activate your plan automatically.
      </p>
    </div>
  );
}
