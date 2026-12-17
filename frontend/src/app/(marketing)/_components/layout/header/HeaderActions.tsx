import { ArrowUpRight } from 'lucide-react';
import { ACCOUNT_LINKS } from '../../data/navigation';
import { ButtonLink } from '../../ui/ButtonLink';

export function HeaderActions() {
  return (
    <div className="hidden items-center gap-2 nav:flex">
      <ButtonLink
        href={ACCOUNT_LINKS.login}
        variant="secondary"
        size="sm"
        prefetch={false}
      >
        Sign in
      </ButtonLink>
      <ButtonLink
        href={ACCOUNT_LINKS.signup}
        variant="primary"
        size="sm"
        prefetch={false}
      >
        Start for free
        <ArrowUpRight
          aria-hidden="true"
          strokeWidth={2}
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
      </ButtonLink>
    </div>
  );
}
