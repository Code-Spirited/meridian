import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { FullPageLoader } from '../../components/ui/loader';
import { NotFoundPage } from '../../pages/NotFoundPage';
import { useMe } from './auth.api';

/**
 * Only allows a "next" address on our own site. Without this check, a link such as
 * /login?next=https://evil.example would send people to another site after signing in
 * (an "open redirect", often used in phishing).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function safeNext(next: string | null, fallback = '/home'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\'))
    return fallback;
  return next;
}

/** Pages for signed-in users. Visitors are sent to sign in, then brought back here. */
export function RequireAuth() {
  const { data: user, isPending } = useMe();
  const location = useLocation();
  if (isPending) return <FullPageLoader />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}

/** Sign-in and sign-up pages: people who are already signed in go straight on. */
export function GuestOnly() {
  const { data: user, isPending } = useMe();
  const [params] = useSearchParams();
  if (isPending) return <FullPageLoader />;
  if (user) return <Navigate to={safeNext(params.get('next'))} replace />;
  return <Outlet />;
}

/** Pages for certain roles only (Studio: instructors; Admin: admins). Others see "not found". */
export function RequireRole({ roles }: { roles: ('instructor' | 'admin')[] }) {
  const { data: user } = useMe();
  if (!user) return null;
  if (!roles.some((role) => user.roles.includes(role))) return <NotFoundPage />;
  return <Outlet />;
}
