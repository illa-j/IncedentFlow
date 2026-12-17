import Link from 'next/link';

export function PublicStatusPageFooter() {
  return (
    <footer className="mt-12 border-t border-zinc-800/70 pt-6 text-center text-[12px] text-zinc-400">
      Status updates refresh automatically every 30 seconds. Powered by{' '}
      <Link
        href="/"
        className="focus-ring rounded-sm font-medium text-indigo-300 hover:text-indigo-200"
      >
        IncidentFlow
      </Link>
      .
    </footer>
  );
}
