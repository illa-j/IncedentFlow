import { memo } from 'react';
import { LogOut } from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import type { Admin } from '@/shared/features/admin/schemas';

interface AdminUserBlockProps {
  readonly admin: Admin;
  readonly onSignOut: () => void;
  readonly signingOut: boolean;
  readonly signOutError: string | null;
}

export const AdminUserBlock = memo(function AdminUserBlock({
  admin,
  onSignOut,
  signingOut,
  signOutError,
}: AdminUserBlockProps) {
  return (
    <div className="border-t border-zinc-800/70 p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-indigo-400/25 bg-indigo-500/[0.14] text-[13px] font-medium text-indigo-200"
        >
          {admin.username.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-medium text-zinc-100">
            {admin.username}
          </p>
          <div className="mt-1">
            <Badge tone={admin.is_owner ? 'success' : 'neutral'}>
              {admin.is_owner ? 'Owner' : 'Admin'}
            </Badge>
          </div>
        </div>
      </div>
      {signOutError ? (
        <p role="alert" className="mt-2 text-[11.5px] leading-4 text-rose-300">
          {signOutError}
        </p>
      ) : null}
      <button
        type="button"
        onClick={onSignOut}
        disabled={signingOut}
        className="focus-ring mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-[#0b0b0e] px-3 text-[12px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <LogOut aria-hidden="true" size={13} strokeWidth={1.9} />
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
    </div>
  );
});
