import { CheckCircle2, XCircle } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { buttonStyles } from '../../components/ui/button';
import { FullPageLoader } from '../../components/ui/loader';
import { useMe, useVerifyEmail } from '../../features/auth/auth.api';
import { ResendVerificationButton } from '../../features/auth/ResendVerificationButton';
import { usePageTitle } from '../../lib/usePageTitle';
import { useUrlToken } from '../../lib/useUrlToken';
import { AuthHeading } from './AuthHeading';

export function VerifyEmailPage() {
  usePageTitle('Confirm your email');
  const token = useUrlToken();
  const { data: user } = useMe();
  const verify = useVerifyEmail();
  const started = useRef(false);

  // Send the token once. (In development React runs effects twice on purpose to reveal
  // bugs; the ref stops a second request, which would fail because links work only once.)
  useEffect(() => {
    if (token && !started.current) {
      started.current = true;
      verify.mutate(token);
    }
  }, [token, verify]);

  const continueHref = user ? '/home' : '/login';

  if (token && (verify.isIdle || verify.isPending)) return <FullPageLoader />;

  if (verify.isSuccess) {
    return (
      <>
        <CheckCircle2 className="mb-5 size-12 text-success" aria-hidden />
        <AuthHeading title="Email confirmed">Thank you. Your account is all set.</AuthHeading>
        <Link to={continueHref} className={buttonStyles('primary', 'lg') + ' w-full'}>
          {user ? 'Continue' : 'Sign in'}
        </Link>
      </>
    );
  }

  return (
    <>
      <XCircle className="mb-5 size-12 text-danger" aria-hidden />
      <AuthHeading title="This link didn’t work">
        Confirmation links work once and expire after 24 hours.{' '}
        {user ? 'You can send yourself a new one.' : 'Sign in to send yourself a new one.'}
      </AuthHeading>
      {user && !user.emailVerified ? (
        <ResendVerificationButton size="lg" className="w-full" />
      ) : (
        <Link to={continueHref} className={buttonStyles('primary', 'lg') + ' w-full'}>
          {user ? 'Continue' : 'Sign in'}
        </Link>
      )}
    </>
  );
}
