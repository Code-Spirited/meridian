import { useQueryClient } from '@tanstack/react-query';
import { Camera } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { PublicUser } from '@meridian/shared';
import { Avatar } from '../../components/ui/avatar';
import { Spinner } from '../../components/ui/loader';
import { api, ApiRequestError } from '../../lib/api';
import { uploadFile } from '../../lib/upload';
import { meQueryKey } from '../auth/auth.api';

/** Profile photo with "change" and "remove". The server crops it to a square WebP. */
export function AvatarPicker({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const setUser = (user: PublicUser) => queryClient.setQueryData(meQueryKey, user);

  async function run(action: () => Promise<{ user: PublicUser }>, message: string) {
    setBusy(true);
    try {
      setUser((await action()).user);
      toast.success(message);
    } catch (e) {
      toast.error(e instanceof ApiRequestError ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <Avatar name={name} imageUrl={imageUrl} size="lg" />
        {busy && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-black/40 text-white">
            <Spinner />
          </span>
        )}
      </div>
      <div className="flex flex-col items-start gap-1">
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-accent-text hover:underline">
          <Camera className="size-4" aria-hidden /> {imageUrl ? 'Change photo' : 'Add a photo'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file)
                void run(
                  () => uploadFile<{ user: PublicUser }>('/me/avatar', { file }),
                  'Photo updated',
                );
            }}
          />
        </label>
        {imageUrl && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(() => api.delete<{ user: PublicUser }>('/me/avatar'), 'Photo removed')
            }
            className="text-sm text-muted hover:text-ink hover:underline"
          >
            Remove photo
          </button>
        )}
      </div>
    </div>
  );
}
