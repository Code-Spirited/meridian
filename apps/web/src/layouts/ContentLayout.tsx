import { FullPageLoader } from '../components/ui/loader';
import { useMe } from '../features/auth/auth.api';
import { AppLayout } from './AppLayout';
import { PublicLayout } from './PublicLayout';

/**
 * For pages everyone can see (Explore, course pages…): signed-in people see them inside
 * their sidebar frame, visitors inside the public frame. Same page, the right surroundings.
 */
export function ContentLayout() {
  const { data: user, isPending } = useMe();
  if (isPending) return <FullPageLoader />;
  return user ? <AppLayout /> : <PublicLayout />;
}
