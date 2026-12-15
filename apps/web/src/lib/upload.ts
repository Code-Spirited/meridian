import { API_PREFIX, apiErrorSchema } from '@meridian/shared';
import { ApiRequestError, refreshSession } from './api';

/**
 * Uploads a file and reports progress (0–100). `fetch` can't report upload progress yet, so
 * this uses the older XMLHttpRequest, which can. Like the API client, it quietly refreshes an
 * expired login once and retries.
 */
export function uploadFile<T>(
  path: string,
  fields: Record<string, string | Blob>,
  onProgress?: (percent: number) => void,
  canRetry = true,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_PREFIX}${path}`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () =>
      reject(
        new ApiRequestError(
          0,
          'NETWORK_ERROR',
          'The upload was interrupted. Check your connection and try again.',
        ),
      );
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // not JSON
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(body as T);
      const parsed = apiErrorSchema.safeParse(body);
      const code = parsed.success ? parsed.data.error.code : 'UPLOAD_FAILED';
      if (canRetry && (code === 'TOKEN_EXPIRED' || code === 'UNAUTHENTICATED')) {
        void refreshSession().then((ok) =>
          ok
            ? uploadFile<T>(path, fields, onProgress, false).then(resolve, reject)
            : reject(
                new ApiRequestError(
                  401,
                  'SESSION_EXPIRED',
                  'Your session has ended. Please sign in again.',
                ),
              ),
        );
        return;
      }
      reject(
        new ApiRequestError(
          xhr.status,
          code,
          parsed.success ? parsed.data.error.message : 'The upload failed. Please try again.',
        ),
      );
    };
    xhr.send(form);
  });
}

/** Reads a video file's length in the browser, before uploading it. */
export function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      if (Number.isFinite(video.duration) && video.duration > 0) resolve(video.duration);
      else reject(new Error('Unknown length'));
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unreadable video'));
    };
    video.src = url;
  });
}
