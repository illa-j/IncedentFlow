export function AdminEmptyState({ message }: { readonly message: string }) {
  return (
    <p className="rounded-2xl border border-dashed border-zinc-800 px-4 py-8 text-center text-[12.5px] text-zinc-400">
      {message}
    </p>
  );
}
