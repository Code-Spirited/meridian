import * as Menu from '@radix-ui/react-dropdown-menu';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { NotificationInfo } from '@meridian/shared';
import { cn } from '../../lib/cn';
import { useMarkNotificationsRead, useNotifications } from './community.api';
import { NotificationIcon } from './notification-icons';
import { timeAgo } from './time-ago';

const PREVIEW_COUNT = 6;

/** The bell in the top bar: a dot with the unread count, and the latest few in a menu. */
export function NotificationsBell() {
  const { data } = useNotifications();
  const mark = useMarkNotificationsRead();
  const navigate = useNavigate();
  const unread = data?.unreadCount ?? 0;

  const open = (n: NotificationInfo) => {
    if (!n.read) mark.one.mutate(n.id);
    navigate(n.link);
  };

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <Bell className="size-5" strokeWidth={1.75} aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ember px-1 text-[10px] font-bold text-white ring-2 ring-bg"
          >
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-1.5 shadow-float data-[state=open]:animate-[menu-in_150ms_ease-out]"
        >
          <div className="flex items-center justify-between px-3 py-2">
            <p className="text-sm font-bold text-ink">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => mark.all.mutate()}
                className="rounded-md text-xs font-semibold text-accent-text hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>
          <Menu.Separator className="my-1 h-px bg-line" />
          {!data || data.items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted">
              You’re all caught up. Answers to your questions and replies show up here.
            </p>
          ) : (
            data.items.slice(0, PREVIEW_COUNT).map((n) => (
              <Menu.Item
                key={n.id}
                onSelect={() => open(n)}
                className="flex cursor-pointer gap-3 rounded-lg px-3 py-2.5 outline-none data-[highlighted]:bg-surface-2"
              >
                <NotificationIcon type={n.type} />
                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm text-ink', !n.read && 'font-semibold')}>{n.title}</p>
                  {n.body && <p className="truncate text-[13px] text-muted">{n.body}</p>}
                  <p className="mt-0.5 text-xs text-muted">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <span
                    className="mt-1.5 size-2 shrink-0 rounded-full bg-ember"
                    aria-label="Unread"
                  />
                )}
              </Menu.Item>
            ))
          )}
          <Menu.Separator className="my-1 h-px bg-line" />
          <Menu.Item
            onSelect={() => navigate('/notifications')}
            className="flex h-10 cursor-pointer items-center justify-center rounded-lg text-sm font-semibold text-ink outline-none data-[highlighted]:bg-surface-2"
          >
            See all notifications
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
