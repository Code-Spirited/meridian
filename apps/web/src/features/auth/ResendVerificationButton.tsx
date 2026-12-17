import { toast } from 'sonner';
import { Button, type ButtonSize, type ButtonVariant } from '../../components/ui/button';
import { Spinner } from '../../components/ui/loader';
import { ApiRequestError } from '../../lib/api';
import { useResendVerification } from './auth.api';

export function ResendVerificationButton({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const resend = useResendVerification();
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      disabled={resend.isPending || resend.isSuccess}
      onClick={() =>
        resend.mutate(undefined, {
          onSuccess: () =>
            toast.success(
              'A new confirmation link is on its way. Check your inbox, and your spam folder too.',
            ),
          onError: (error) =>
            toast.error(
              error instanceof ApiRequestError
                ? error.message
                : 'Could not send the email. Try again.',
            ),
        })
      }
    >
      {resend.isPending && <Spinner />}
      {resend.isSuccess ? 'Email sent' : 'Send a new link'}
    </Button>
  );
}
