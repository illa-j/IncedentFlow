'use client';

import { memo, useCallback, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logout } from '@/shared/features/auth/api';
import type { UserProfile } from '@/shared/features/auth/schemas';
import { UserBlock } from './UserBlock';

interface ConsoleAccountBlockProps {
  readonly user: UserProfile;
}

export const ConsoleAccountBlock = memo(function ConsoleAccountBlock({
  user,
}: ConsoleAccountBlockProps) {
  const queryClient = useQueryClient();
  const {
    mutate: signOut,
    isPending: signingOut,
    error: signOutErrorSource,
  } = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear();
      window.location.assign(
        new URL('/login', window.location.origin).toString(),
      );
    },
  });

  const signOutRef = useRef(signOut);
  useEffect(() => {
    signOutRef.current = signOut;
  }, [signOut]);

  const handleSignOut = useCallback(() => {
    signOutRef.current();
  }, []);

  const signOutError =
    signOutErrorSource instanceof Error ? signOutErrorSource.message : null;

  return (
    <UserBlock
      user={user}
      onSignOut={handleSignOut}
      signingOut={signingOut}
      signOutError={signOutError}
    />
  );
});
