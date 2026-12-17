'use client';

import { memo, useCallback, useEffect, useRef } from 'react';
import { useAdminLogout } from '@/shared/features/admin/hooks';
import type { Admin } from '@/shared/features/admin/schemas';
import { AdminUserBlock } from './AdminUserBlock';

interface AdminAccountBlockProps {
  readonly admin: Admin;
}

export const AdminAccountBlock = memo(function AdminAccountBlock({
  admin,
}: AdminAccountBlockProps) {
  const logoutMutation = useAdminLogout();
  const logoutRef = useRef(logoutMutation);

  useEffect(() => {
    logoutRef.current = logoutMutation;
  }, [logoutMutation]);

  const handleSignOut = useCallback(() => {
    logoutRef.current.mutate(undefined, {
      onSuccess: () => {
        window.location.assign(
          new URL('/admin/login', window.location.origin).toString(),
        );
      },
    });
  }, []);

  const signOutError =
    logoutMutation.error instanceof Error ? logoutMutation.error.message : null;

  return (
    <AdminUserBlock
      admin={admin}
      onSignOut={handleSignOut}
      signingOut={logoutMutation.isPending}
      signOutError={signOutError}
    />
  );
});
