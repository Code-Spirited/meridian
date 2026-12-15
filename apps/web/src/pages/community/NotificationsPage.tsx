import { Link } from 'react-router';
import { Button } from '../../components/ui/button';
import { useMarkNotificationsRead, useNotifications } from '../../features/community/community.api';
import { NotificationIcon } from '../../features/community/notification-icons';
import { timeAgo } from '../../features/community/time-ago';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';

export function NotificationsPage() {
  usePageTitle('Notifications');
  const { data, isPending } = useNotifications();
  const mark = useMarkNotificationsRead();
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">Notifications</h1>
          <p className="mt-2 text-muted">
            The last 90 days of activity about your learning and teaching.
          </p>
        </div>
        {data && data.unreadCount > 0 && (
          <Button variant="secondary" size="sm" onClick={() => mark.all.mutate()}>
            Mark all as read
          </Button>
        )}
      </div>
      {isPending ? (
        <div className="mt-8 h-40 animate-pulse rounded-card bg-surface" aria-hidden />
      ) : !data || data.items.length === 0 ? (
        <div className="mt-8 rounded-card border border-dashed border-line px-6 py-14 text-center">
          <p className="font-bold text-ink">You’re all caught up</p>
          <p className="mt-1 text-muted">
            When someone answers your question or replies to your review, you’ll see it here.
          </p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-line overflow-hidden rounded-card bg-surface shadow-card">
          {data.items.map((n) => (
            <li key={n.id}>
              <Link
                to={n.link}
                onClick={() => !n.read && mark.one.mutate(n.id)}
                className={cn(
                  'flex gap-4 px-5 py-4 transition-colors hover:bg-surface-2 sm:px-6',
                  !n.read && 'bg-accent-soft/40',
                )}
              >
                <NotificationIcon type={n.type} />
                <div className="min-w-0 flex-1">
                  <p className={cn('text-[15px] text-ink', !n.read && 'font-semibold')}>
                    {n.title}
                    {!n.read && <span className="sr-only"> (unread)</span>}
                  </p>
                  {n.body && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{n.body}</p>}
                  <p className="mt-1 text-xs text-muted">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <span className="mt-2 size-2.5 shrink-0 rounded-full bg-ember" aria-hidden />
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
