import type { UseFormRegister } from 'react-hook-form';
import type { StatusPageFormValues } from '../../schemas';

interface StatusPageVisibilityFieldProps {
  readonly register: UseFormRegister<StatusPageFormValues>;
}

export function StatusPageVisibilityField({
  register,
}: StatusPageVisibilityFieldProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-zinc-800/80 bg-[#0b0b0e] px-3.5 py-3">
      <input
        id="status-page-public"
        type="checkbox"
        {...register('is_public')}
        className="mt-0.5 h-4 w-4 rounded border-zinc-700 bg-zinc-900 accent-indigo-500"
      />
      <label htmlFor="status-page-public" className="min-w-0">
        <span className="block text-[12.5px] font-medium text-zinc-200">
          Public page
        </span>
        <span className="mt-0.5 block text-[11.5px] leading-4 text-zinc-400">
          Anyone with the link can view this status page. When disabled, the
          public URL returns not found.
        </span>
      </label>
    </div>
  );
}
