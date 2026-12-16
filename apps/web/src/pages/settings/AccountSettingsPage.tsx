import { zodResolver } from '@hookform/resolvers/zod';
import { Laptop } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import {
  changePasswordSchema,
  deleteAccountSchema,
  PASSWORD_MIN,
  type ChangePasswordInput,
  type DeleteAccountInput,
} from '@meridian/shared';
import { FormAlert, PasswordField } from '../../components/form/fields';
import { applyServerErrors } from '../../components/form/server-errors';
import { Button } from '../../components/ui/button';
import { Dialog } from '../../components/ui/dialog';
import { Spinner } from '../../components/ui/loader';
import {
  useChangePassword,
  useDeleteAccount,
  useEndOtherSessions,
  useEndSession,
  useSessions,
} from '../../features/account/account.api';
import { ApiRequestError } from '../../lib/api';
import { usePageTitle } from '../../lib/usePageTitle';
import { SettingsCard } from './SettingsLayout';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function ChangePasswordCard() {
  const change = useChangePassword();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await change.mutateAsync(values);
      form.reset();
      toast.success('Password changed. Other devices have been signed out.');
    } catch (error) {
      setFormError(applyServerErrors(error, form.setError, ['currentPassword', 'newPassword']));
    }
  });

  return (
    <SettingsCard
      title="Password"
      description="Changing your password signs you out on every other device."
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError && <FormAlert>{formError}</FormAlert>}
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...form.register('currentPassword')}
        />
        <PasswordField
          label="New password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          error={errors.newPassword?.message}
          {...form.register('newPassword')}
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Spinner />}
            Change password
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}

function SessionsCard() {
  const { data: sessions, isPending, isError, refetch } = useSessions();
  const endSession = useEndSession();
  const endOthers = useEndOtherSessions();
  const others = sessions?.filter((s) => !s.current) ?? [];

  return (
    <SettingsCard
      title="Where you’re signed in"
      description="Sign out of devices you don’t recognize or no longer use."
    >
      {isPending ? (
        <div className="space-y-3" aria-hidden>
          {[0, 1].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-2" />
          ))}
        </div>
      ) : isError ? (
        <FormAlert>
          Couldn’t load your devices.{' '}
          <button type="button" className="underline" onClick={() => refetch()}>
            Try again
          </button>
        </FormAlert>
      ) : (
        <>
          <ul className="divide-y divide-line">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center gap-4 py-3.5 first:pt-0">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted">
                  <Laptop className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    {s.device}
                    {s.current && (
                      <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">
                        This device
                      </span>
                    )}
                  </p>
                  <p className="text-[13px] text-muted">
                    Last active {dateFormat.format(new Date(s.lastUsedAt))}
                  </p>
                </div>
                {!s.current && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={endSession.isPending}
                    onClick={() =>
                      endSession.mutate(s.id, {
                        onSuccess: () => toast.success(`Signed out of ${s.device}`),
                        onError: () => toast.error('Couldn’t sign out that device. Try again.'),
                      })
                    }
                  >
                    Sign out
                  </Button>
                )}
              </li>
            ))}
          </ul>
          {others.length > 0 && (
            <div className="mt-4 flex justify-end border-t border-line pt-4">
              <Button
                variant="secondary"
                size="sm"
                disabled={endOthers.isPending}
                onClick={() =>
                  endOthers.mutate(undefined, {
                    onSuccess: () => toast.success('Signed out of all other devices'),
                    onError: () => toast.error('Something went wrong. Try again.'),
                  })
                }
              >
                Sign out all other devices
              </Button>
            </div>
          )}
        </>
      )}
    </SettingsCard>
  );
}

function DeleteAccountCard() {
  const [open, setOpen] = useState(false);
  const remove = useDeleteAccount();
  const navigate = useNavigate();
  const form = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await remove.mutateAsync(values);
      navigate('/', { replace: true });
      toast.success('Your account has been deleted.');
    } catch (error) {
      form.setError('password', {
        message:
          error instanceof ApiRequestError ? error.message : 'Something went wrong. Try again.',
      });
    }
  });

  return (
    <SettingsCard
      title="Delete account"
      tone="danger"
      description="Permanently delete your account and personal data. This can’t be undone."
    >
      <Button variant="danger" onClick={() => setOpen(true)}>
        Delete my account
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) form.reset();
        }}
        title="Delete your account?"
        description="Your profile and sign-ins are removed permanently. Enter your password to confirm."
      >
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <PasswordField
            label="Password"
            autoComplete="current-password"
            autoFocus
            error={errors.password?.message}
            {...form.register('password')}
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Keep my account
            </Button>
            <Button type="submit" variant="danger" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              Delete permanently
            </Button>
          </div>
        </form>
      </Dialog>
    </SettingsCard>
  );
}

export function AccountSettingsPage() {
  usePageTitle('Account & security');
  return (
    <div className="space-y-6">
      <ChangePasswordCard />
      <SessionsCard />
      <DeleteAccountCard />
    </div>
  );
}
