import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { PASSWORD_MIN, signupSchema, type SignupInput } from '@meridian/shared';
import { FormAlert, PasswordField, TextField } from '../../components/form/fields';
import { applyServerErrors } from '../../components/form/server-errors';
import { Button } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { useSignup } from '../../features/auth/auth.api';
import { safeNext } from '../../features/auth/guards';
import { usePageTitle } from '../../lib/usePageTitle';
import { GoogleButton } from '../../features/auth/GoogleButton';
import { AuthHeading } from './AuthHeading';

export function SignupPage() {
  usePageTitle('Create your account');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const signup = useSignup();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await signup.mutateAsync(values);
      navigate(safeNext(params.get('next')), { replace: true });
    } catch (error) {
      setFormError(applyServerErrors(error, form.setError, ['name', 'email', 'password']));
    }
  });

  const loginHref = params.get('next')
    ? `/login?next=${encodeURIComponent(params.get('next')!)}`
    : '/login';

  return (
    <>
      <AuthHeading title="Create your account">
        Free to join. Start learning in a minute.
      </AuthHeading>
      <GoogleButton next={params.get('next')} />
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError && (
          <FormAlert>
            {formError}{' '}
            {signup.error && 'code' in signup.error && signup.error.code === 'EMAIL_TAKEN' && (
              <Link to={loginHref} className="underline">
                Sign in
              </Link>
            )}
          </FormAlert>
        )}
        <TextField
          label="Your name"
          autoComplete="name"
          autoFocus
          error={errors.name?.message}
          {...form.register('name')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters. A short phrase is easy to remember and hard to guess.`}
          error={errors.password?.message}
          {...form.register('password')}
        />
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Create account
        </Button>
        <p className="text-center text-[13px] leading-relaxed text-muted">
          By creating an account, you agree to our{' '}
          <Link to="/terms" className="font-medium text-ink underline underline-offset-2">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="font-medium text-ink underline underline-offset-2">
            Privacy Policy
          </Link>
          .
        </p>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to={loginHref} className="font-semibold text-accent-text hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
