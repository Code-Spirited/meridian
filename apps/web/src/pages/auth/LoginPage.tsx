import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { loginSchema, type LoginInput } from '@meridian/shared';
import { FormAlert, PasswordField, TextField } from '../../components/form/fields';
import { applyServerErrors } from '../../components/form/server-errors';
import { Button } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { useLogin } from '../../features/auth/auth.api';
import { safeNext } from '../../features/auth/guards';
import { usePageTitle } from '../../lib/usePageTitle';
import { GoogleButton } from '../../features/auth/GoogleButton';
import { AuthHeading } from './AuthHeading';

export function LoginPage() {
  usePageTitle('Sign in');
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const login = useLogin();
  const [formError, setFormError] = useState<string | null>(null);
  const notice = (location.state as { notice?: string } | null)?.notice;
  const googleError = (
    {
      google: 'Google sign-in didn’t work. Please try again, or use your email instead.',
      'google-unavailable': 'Google sign-in isn’t available right now. Please use your email.',
      suspended: 'This account is suspended. Please contact support.',
    } as Record<string, string | undefined>
  )[params.get('error') ?? ''];

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login.mutateAsync(values);
      navigate(safeNext(params.get('next')), { replace: true });
    } catch (error) {
      setFormError(applyServerErrors(error, form.setError, ['email', 'password']));
    }
  });

  const signupHref = params.get('next')
    ? `/signup?next=${encodeURIComponent(params.get('next')!)}`
    : '/signup';

  return (
    <>
      <AuthHeading title="Welcome back">Sign in to continue learning.</AuthHeading>
      <GoogleButton next={params.get('next')} />
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {notice && <FormAlert tone="success">{notice}</FormAlert>}
        {googleError && !formError && <FormAlert>{googleError}</FormAlert>}
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          error={errors.email?.message}
          {...form.register('email')}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          error={errors.password?.message}
          aside={
            <Link
              to="/forgot-password"
              className="text-[13px] font-semibold text-accent-text hover:underline"
            >
              Forgot password?
            </Link>
          }
          {...form.register('password')}
        />
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Sign in
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        New to Meridian?{' '}
        <Link to={signupHref} className="font-semibold text-accent-text hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
