import { Check } from 'lucide-react';

export function BillingPlanFeatureList({
  features,
}: {
  readonly features: readonly string[];
}) {
  return (
    <ul className="mt-5 flex-1 space-y-2.5">
      {features.map((feature) => (
        <li
          key={feature}
          className="flex items-start gap-2 text-[12.5px] leading-5 text-zinc-300"
        >
          <Check
            aria-hidden="true"
            size={13}
            strokeWidth={2.2}
            className="mt-0.5 shrink-0 text-emerald-400"
          />
          {feature}
        </li>
      ))}
    </ul>
  );
}
