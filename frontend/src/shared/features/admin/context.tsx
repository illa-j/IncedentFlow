'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Admin } from './schemas';

const AdminSessionContext = createContext<Admin | null>(null);

export function AdminSessionProvider({
  admin,
  children,
}: {
  readonly admin: Admin;
  readonly children: ReactNode;
}) {
  const value = useMemo<Admin>(
    () => ({
      id: admin.id,
      username: admin.username,
      is_owner: admin.is_owner,
    }),
    [admin.id, admin.username, admin.is_owner],
  );

  return (
    <AdminSessionContext.Provider value={value}>
      {children}
    </AdminSessionContext.Provider>
  );
}

export function useAdminSession(): Admin {
  const admin = useContext(AdminSessionContext);
  if (!admin) {
    throw new Error('useAdminSession must be used inside AdminSessionProvider');
  }
  return admin;
}
