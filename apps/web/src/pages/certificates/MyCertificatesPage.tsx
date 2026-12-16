import { Award } from 'lucide-react';
import { Link } from 'react-router';
import { buttonStyles } from '../../components/ui/button';
import { CertificateActions } from '../../features/certificates/CertificateActions';
import { useMyCertificates } from '../../features/certificates/certificates.api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'long' });

export function MyCertificatesPage() {
  usePageTitle('Certificates');
  const { data: certificates, isPending } = useMyCertificates();
  return (
    <div className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-ink">Certificates</h1>
      <p className="mt-2 text-muted">
        Earned by finishing a course: every lesson done, every quiz passed. Each has a public link
        anyone can use to check it’s genuine.
      </p>
      {isPending ? (
        <div className="mt-8 h-32 animate-pulse rounded-card bg-surface" aria-hidden />
      ) : !certificates || certificates.length === 0 ? (
        <div className="mt-8 rounded-card border border-dashed border-line px-6 py-14 text-center">
          <Award className="mx-auto size-8 text-muted" aria-hidden />
          <p className="mt-3 font-bold text-ink">No certificates yet</p>
          <p className="mt-1 text-muted">Finish a course and its certificate appears here.</p>
          <Link to="/learn" className={cn(buttonStyles('secondary'), 'mt-6')}>
            Continue learning
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {certificates.map((c) => (
            <li key={c.code} className="rounded-card bg-surface p-6 shadow-card">
              <div className="flex flex-wrap items-start gap-4">
                <span
                  className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-text"
                  aria-hidden
                >
                  <Award className="size-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold tracking-tight text-ink">{c.courseTitle}</h2>
                  <p className="mt-1 text-sm text-muted">
                    Issued {dateFormat.format(new Date(c.issuedAt))} · {c.instructorName} ·{' '}
                    <span className="font-mono text-xs">{c.code}</span>
                  </p>
                  {c.revokedAt ? (
                    <p className="mt-3 text-sm font-semibold text-danger">
                      Withdrawn on {dateFormat.format(new Date(c.revokedAt))} (the course was
                      refunded).
                    </p>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <CertificateActions code={c.code} />
                      <Link to={`/certificates/${c.code}`} className={buttonStyles('ghost', 'sm')}>
                        View check page
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
