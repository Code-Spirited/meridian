import { Download, Link2 } from 'lucide-react';
import { toast } from 'sonner';
import { buttonStyles } from '../../components/ui/button';
import { cn } from '../../lib/cn';
import { certificatePdfUrl, certificateShareUrl } from './certificates.api';

/** "Download PDF" and "Copy link": the two things people do with a certificate. */
export function CertificateActions({ code, className }: { code: string; className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      <a href={certificatePdfUrl(code)} download className={buttonStyles('primary', 'sm')}>
        <Download className="size-4" aria-hidden /> Download PDF
      </a>
      <button
        type="button"
        className={buttonStyles('secondary', 'sm')}
        onClick={() =>
          navigator.clipboard
            .writeText(certificateShareUrl(code))
            .then(() => toast.success('Link copied. Anyone with it can check your certificate.'))
            .catch(() => toast.error('Couldn’t copy. The link is in your address bar.'))
        }
      >
        <Link2 className="size-4" aria-hidden /> Copy link
      </button>
    </div>
  );
}
