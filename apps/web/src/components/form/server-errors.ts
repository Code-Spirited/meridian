import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiRequestError } from '../../lib/api';

/**
 * Shows the API's field-by-field errors next to the right inputs (for example
 * "Your current password is incorrect" under the current-password field).
 * Returns a general message for anything that isn't about one field.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!(error instanceof ApiRequestError)) return 'Something went wrong. Please try again.';
  let placed = false;
  for (const issue of error.fieldIssues) {
    if ((fields as readonly string[]).includes(issue.path)) {
      setError(issue.path as Path<T>, { message: issue.message });
      placed = true;
    }
  }
  return placed && error.code !== 'TOO_MANY_REQUESTS' ? null : error.message;
}
