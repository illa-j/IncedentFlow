import { memo } from 'react';
import Image from 'next/image';

interface LogoProps {
  readonly className?: string;
  readonly priority?: boolean;
}

export const Logo = memo(function Logo({
  className,
  priority = false,
}: LogoProps) {
  return (
    <span className={className}>
      <Image
        src="/brand/incidentflow-mark.png"
        alt=""
        aria-hidden="true"
        width={32}
        height={32}
        sizes="32px"
        priority={priority}
        fetchPriority={priority ? 'high' : undefined}
        draggable={false}
        className="h-8 w-8 shrink-0 select-none drop-shadow-[0_0_12px_rgba(99,102,241,0.3)]"
      />

      <span className="text-[15.5px] font-semibold leading-none tracking-[-0.025em] text-zinc-50">
        IncidentFlow
      </span>
    </span>
  );
});
