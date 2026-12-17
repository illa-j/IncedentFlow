import { AdminUserDetailView } from '../../_components/users/AdminUserDetailView';

interface AdminUserPageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export default async function AdminUserPage({ params }: AdminUserPageProps) {
  const { id } = await params;
  return <AdminUserDetailView userId={id} />;
}
