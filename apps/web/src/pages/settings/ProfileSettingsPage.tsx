import { zodResolver } from '@hookform/resolvers/zod';
import { BadgeCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { updateProfileSchema, type UpdateProfileInput } from '@meridian/shared';
import { FormAlert, TextAreaField, TextField } from '../../components/form/fields';
import { applyServerErrors } from '../../components/form/server-errors';
import { AvatarPicker } from '../../features/account/AvatarPicker';
import { Button } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { useUpdateProfile } from '../../features/account/account.api';
import { useMe } from '../../features/auth/auth.api';
import { usePageTitle } from '../../lib/usePageTitle';
import { SettingsCard } from './SettingsLayout';

export function ProfileSettingsPage() {
  usePageTitle('Profile settings');
  const { data: user } = useMe();
  const update = useUpdateProfile();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    values: { name: user?.name ?? '', headline: user?.headline ?? '', bio: user?.bio ?? '' },
  });
  const { errors, isSubmitting, isDirty } = form.formState;
  const bioLength = (useWatch({ control: form.control, name: 'bio' }) ?? '').length;
  const liveName = useWatch({ control: form.control, name: 'name' });

  if (!user) return null;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await update.mutateAsync(values);
      toast.success('Profile saved');
    } catch (error) {
      setFormError(applyServerErrors(error, form.setError, ['name', 'headline', 'bio']));
    }
  });

  return (
    <div className="space-y-6">
      <SettingsCard
        title="Your profile"
        description="This is how instructors and other learners will see you."
      >
        <div className="mb-8 flex items-center gap-4">
          <AvatarPicker name={liveName || user.name} imageUrl={user.avatarUrl} />
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{user.email}</p>
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-[13px] font-medium">
              {user.emailVerified ? (
                <>
                  <BadgeCheck className="size-4 text-success" aria-hidden />
                  <span className="text-success">Email confirmed</span>
                </>
              ) : (
                <span className="text-warning">Email not confirmed yet</span>
              )}
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-5">
          {formError && <FormAlert>{formError}</FormAlert>}
          <TextField
            label="Name"
            autoComplete="name"
            error={errors.name?.message}
            {...form.register('name')}
          />
          <TextField
            label="Headline"
            placeholder="e.g. Designer learning to code"
            hint="One line about you."
            error={errors.headline?.message}
            {...form.register('headline')}
          />
          <TextAreaField
            label="Bio"
            placeholder="What are you learning, and why?"
            error={errors.bio?.message}
            aside={<span className="text-[13px] text-muted tabular-nums">{bioLength} / 1,000</span>}
            {...form.register('bio')}
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting || !isDirty}>
              {isSubmitting && <Spinner />}
              Save changes
            </Button>
          </div>
        </form>
      </SettingsCard>
    </div>
  );
}
