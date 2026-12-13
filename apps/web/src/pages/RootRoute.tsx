import { Navigate } from 'react-router';
import { useMe } from '../features/auth/auth.api';
import { HomePage } from './HomePage';

/** "/" is the public home for visitors; signed-in people go to their own home. */
export function RootRoute() {
  const { data: user } = useMe();
  return user ? <Navigate to="/home" replace /> : <HomePage />;
}
