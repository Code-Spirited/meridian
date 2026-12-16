import { BadgeCheck, CircleAlert, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { CERTIFICATE_CODE_PATTERN } from '@meridian/shared';
import { Button } from '../../components/ui/button';
import { FullPageLoader } from '../../components/ui/loader';
import { CertificateActions } from '../../features/certificates/CertificateActions';
import { useCertificate } from '../../features/certificates/certificates.api';
import { usePageTitle } from '../../lib/usePageTitle';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' });

/** Lets someone type another code, e.g. from a printed certificate. */
function CheckAnother() {
  const [code, setCode] = useState('');
  const navigate = useNavigate();
  const normalized = code.trim().toUpperCase();
  return (
    <form
      className="mt-6 flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (CERTIFICATE_CODE_PATTERN.test(normalized)) navigate(`/certificates/${normalized}`);
      }}
    >
      <label htmlFor="check-code" className="sr-only">
        Certificate code
      </label>
      <input
        id="check-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="MRD-XXXX-XXXX"
        className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 font-mono text-[15px] text-ink uppercase placeholder:text-muted/70 focus:border-accent-text focus:ring-4 focus:ring-accent/20 focus:outline-none"
      />
      <Button
        type="submit"
        variant="secondary"
        disabled={!CERTIFICATE_CODE_PATTERN.test(normalized)}
      >
        Check
      </Button>
    </form>
  );
}

/** Public: anyone with the link can confirm a certificate is genuine. */
export function CertificateCheckPage() {
  const { code = '' } = useParams();
  const { data: certificate, isPending, isError } = useCertificate(code);
  usePageTitle(certificate ? `Certificate: ${certificate.learnerName}` : 'Check a certificate');

  if (isPending) return <FullPageLoader />;

  if (isError || !certificate) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 sm:py-24">
        <div className="rounded-card bg-surface p-8 shadow-card">
          <SearchX className="size-8 text-muted" aria-hidden />
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-ink">No certificate found</h1>
          <p className="mt-2 text-muted">
            No Meridian certificate has the code{' '}
            <span className="font-mono text-ink">{code.toUpperCase()}</span>. Check it for typos:
            codes look like MRD-7K4P-Q2XM.
          </p>
          <CheckAnother />
        </div>
      </div>
    );
  }

  const revoked = Boolean(certificate.revokedAt);

  return (
    <div className="mx-auto max-w-2xl px-5 py-12 sm:py-20">
      <article className="relative overflow-hidden rounded-card bg-surface p-8 shadow-float sm:p-12">
        <span aria-hidden className="absolute inset-y-0 left-0 w-2 bg-accent" />
        {revoked ? (
          <p className="inline-flex items-center gap-2 rounded-full bg-danger-soft px-3 py-1.5 text-sm font-semibold text-danger">
            <CircleAlert className="size-4" aria-hidden /> Withdrawn certificate
          </p>
        ) : (
          <p className="inline-flex items-center gap-2 rounded-full bg-success-soft px-3 py-1.5 text-sm font-semibold text-success">
            <BadgeCheck className="size-4" aria-hidden /> Verified by Meridian
          </p>
        )}
        <h1 className="mt-6 text-sm font-semibold tracking-[0.2em] text-accent-text uppercase">
          Certificate of completion
        </h1>
        <p className="mt-6 text-muted">This certifies that</p>
        <p className="mt-1 text-[34px] leading-tight font-extrabold tracking-tight text-balance text-ink">
          {certificate.learnerName}
        </p>
        <p className="mt-4 text-muted">completed the course</p>
        <p className="mt-1 text-xl font-bold text-ink">
          <Link to={`/courses/${certificate.courseSlug}`} className="hover:underline">
            {certificate.courseTitle}
          </Link>
        </p>
        <dl className="mt-8 grid gap-5 border-t border-line pt-6 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Instructor</dt>
            <dd className="mt-1 font-semibold text-ink">{certificate.instructorName}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Issued</dt>
            <dd className="mt-1 font-semibold text-ink">
              {dateFormat.format(new Date(certificate.issuedAt))}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold tracking-wide text-muted uppercase">Code</dt>
            <dd className="mt-1 font-mono font-semibold text-ink">{certificate.code}</dd>
          </div>
        </dl>
        {revoked ? (
          <p className="mt-6 text-sm text-muted">
            This certificate was withdrawn on {dateFormat.format(new Date(certificate.revokedAt!))},
            so it no longer counts as earned.
          </p>
        ) : (
          <CertificateActions code={certificate.code} className="mt-8" />
        )}
      </article>
      <p className="mt-6 text-center text-sm text-muted">
        Meridian issues a certificate only when every lesson is done and every quiz is passed.
      </p>
    </div>
  );
}
