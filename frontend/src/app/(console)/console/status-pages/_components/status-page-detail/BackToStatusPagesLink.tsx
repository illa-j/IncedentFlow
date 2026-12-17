import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export function BackToStatusPagesLink() {
  return (
    <Link
      href="/console/status-pages"
      className="focus-ring inline-flex items-center gap-1.5 rounded-sm text-[12.5px] text-zinc-400 transition-colors hover:text-zinc-100"
    >
      <ArrowLeft aria-hidden="true" size={14} strokeWidth={1.9} />
      All status pages
    </Link>
  );
}
