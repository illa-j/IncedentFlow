import { AdminBackToUsersLink } from '../AdminBackToUsersLink';

interface AdminUserDetailHeaderProps {
  readonly isOwner: boolean;
  readonly isBlocked: boolean;
  readonly blockPending: boolean;
  readonly onBlock: () => void;
  readonly onDelete: () => void;
}

export function AdminUserDetailHeader({
  isOwner,
  isBlocked,
  blockPending,
  onBlock,
  onDelete,
}: AdminUserDetailHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <AdminBackToUsersLink />
        <h1 className="mt-3 text-[clamp(1.8rem,3vw,2.3rem)] font-semibold tracking-[-0.04em] text-zinc-50">
          User details
        </h1>
      </div>
      {isOwner ? (
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onBlock}
            disabled={blockPending}
            className="btn-secondary focus-ring inline-flex h-10 items-center justify-center rounded-[10px] px-4 text-[12.5px] font-medium disabled:opacity-60"
          >
            {isBlocked ? 'Unblock user' : 'Block user'}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="focus-ring inline-flex h-10 items-center justify-center rounded-[10px] border border-rose-500/30 bg-rose-500/[0.06] px-4 text-[12.5px] font-medium text-rose-200 hover:bg-rose-500/[0.12]"
          >
            Delete user
          </button>
        </div>
      ) : null}
    </div>
  );
}
