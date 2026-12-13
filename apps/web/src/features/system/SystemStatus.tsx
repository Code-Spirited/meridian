import { useQuery } from '@tanstack/react-query';
import { API_PREFIX, healthSchema, type Health } from '@meridian/shared';
import { cn } from '../../lib/cn';

/** Reads GET /api/v1/health. A 503 answer still carries a valid health body. */
async function fetchHealth(): Promise<Health> {
  const response = await fetch(`${API_PREFIX}/health`);
  return healthSchema.parse(await response.json());
}

/**
 * A small, honest status line in the footer: shows whether the website can reach the
 * server and the database. It is also our first real "frontend → backend → database" trip.
 */
export function SystemStatus() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    refetchInterval: 60_000,
    retry: 1,
  });

  let tone = 'bg-muted';
  let text = 'Checking status…';
  if (isError) {
    tone = 'bg-danger';
    text = 'Service unavailable';
  } else if (data?.status === 'ok') {
    tone = 'bg-success';
    text = 'All systems normal';
  } else if (data) {
    tone = 'bg-warning';
    text = 'Some features are unavailable';
  }

  return (
    <p className="inline-flex items-center gap-2 text-[13px] text-muted" role="status">
      <span className={cn('size-2 rounded-full', tone, isPending && 'animate-pulse')} aria-hidden />
      {text}
    </p>
  );
}
