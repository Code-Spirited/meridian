import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { PASSWORD_MIN, passwordSchema } from '@meridian/shared';
import { z } from 'zod';
import { FormAlert, PasswordField } from '../../components/form/fields';
import { applyServerErrors } from '../../components/form/server-errors';
import { Button, buttonStyles } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { useResetPassword } from '../../features/auth/auth.api';
import { usePageTitle } from '../../lib/usePageTitle';
import { useUrlToken } from '../../lib/useUrlToken';
import { AuthHeading } from './AuthHeading';

const formSchema = z.object({ password: passwordSchema });

export function ResetPasswordPage() {
  usePageTitle('Choose a new password');
  const token = useUrlToken();
  const navigate = useNavigate();
  const reset = useResetPassword();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  if (!token) {
    return (
      <>
        <AuthHeading title="This link is incomplete">
          Open the link from your email again, or ask for a new one.
        </AuthHeading>
        <Link to="/forgot-password" className={buttonStyles('primary', 'lg') + ' w-full'}>
          Request a new link
        </Link>
      </>
    );
  }

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setFormError(null);
    try {
      await reset.mutateAsync({ token, password });
      toast.success('Your password has been changed. You’re signed in.');
      navigate('/home', { replace: true });
    } catch (error) {
      setFormError(applyServerErrors(error, form.setError, ['password']));
    }
  });

  return (
    <>
      <AuthHeading title="Choose a new password">
        For your security, this signs you out on all other devices.
      </AuthHeading>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError && (
          <FormAlert>
            {formError}{' '}
            <Link to="/forgot-password" className="underline">
              Request a new link
            </Link>
          </FormAlert>
        )}
        <PasswordField
          label="New password"
          autoComplete="new-password"
          autoFocus
          hint={`At least ${PASSWORD_MIN} characters.`}
          error={errors.password?.message}
          {...form.register('password')}
        />
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Save new password
        </Button>
      </form>
    </>
  );
}
