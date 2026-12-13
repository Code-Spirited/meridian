import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@meridian/shared';
import { FormAlert, TextField } from '../../components/form/fields';
import { applyServerErrors } from '../../components/form/server-errors';
import { Button } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { useForgotPassword } from '../../features/auth/auth.api';
import { usePageTitle } from '../../lib/usePageTitle';
import { AuthHeading } from './AuthHeading';

export function ForgotPasswordPage() {
  usePageTitle('Reset your password');
  const forgot = useForgotPassword();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await forgot.mutateAsync(values);
      setSentTo(values.email);
    } catch (error) {
      setFormError(applyServerErrors(error, form.setError, ['email']));
    }
  });

  if (sentTo) {
    // The same message whether or not the account exists (the API never says which).
    return (
      <div>
        <span className="mb-6 grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent-text">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <AuthHeading title="Check your email">
          If an account exists for <strong className="font-semibold text-ink">{sentTo}</strong>,
          we’ve sent a link to choose a new password. It works for 1 hour. Don’t see it? Check your
          spam folder.
        </AuthHeading>
        <Link to="/login" className="text-sm font-semibold text-accent-text hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <>
      <AuthHeading title="Forgot your password?">
        Enter the email you signed up with, and we’ll send you a link to choose a new one.
      </AuthHeading>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError && <FormAlert>{formError}</FormAlert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          error={errors.email?.message}
          {...form.register('email')}
        />
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Send reset link
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Remembered it?{' '}
        <Link to="/login" className="font-semibold text-accent-text hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
