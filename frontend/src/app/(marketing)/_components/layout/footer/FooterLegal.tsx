export function FooterLegal() {
  const year = new Date().getFullYear();

  return (
    <div className="border-t border-zinc-900/70">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-5 py-5 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
        <p className="font-mono text-[10px] leading-4 text-zinc-400">
          © {year} IncidentFlow. All rights reserved.
        </p>
      </div>
    </div>
  );
}
