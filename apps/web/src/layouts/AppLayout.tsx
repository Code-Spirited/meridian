import * as Menu from '@radix-ui/react-dropdown-menu';
import {
  BookOpen,
  GraduationCap,
  Inbox,
  Receipt,
  PenTool,
  Award,
  LayoutDashboard,
  Heart,
  MessagesSquare,
  Home,
  LibraryBig,
  LogOut,
  Settings,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { APP_NAME } from '@meridian/shared';
import { Avatar } from '../components/ui/avatar';
import { Logo } from '../components/ui/logo';
import { useLogout, useMe } from '../features/auth/auth.api';
import { NotificationsBell } from '../features/community/NotificationsBell';
import { ThemeToggle } from '../features/theme/ThemeToggle';
import { cn } from '../lib/cn';
import { initialsOf } from '../lib/initials';

/**
 * The frame for signed-in users (ARCHITECTURE.md §6):
 * - large screens: full sidebar with labels
 * - tablets: slim sidebar with icons only
 * - phones: top bar + bottom tab bar within thumb reach
 * Items appear as their pages are built (Explore, My Learning… arrive in later phases).
 */
interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const baseNavItems: NavItem[] = [
  { to: '/home', label: 'Home', icon: Home, end: true },
  { to: '/courses', label: 'Courses', icon: LibraryBig },
  { to: '/learn', label: 'My Learning', icon: BookOpen, end: true },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/certificates', label: 'Certificates', icon: Award },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/** The sidebar shows Studio and Admin only to people who have those roles. */
function useNavItems(): NavItem[] {
  const { data: user } = useMe();
  const roles = user?.roles ?? [];
  const items = [...baseNavItems];
  const settings = items.pop()!; // keep Settings last
  if (roles.includes('instructor') || roles.includes('admin'))
    items.push({ to: '/studio', label: 'Studio', icon: PenTool, end: true });
  if (roles.includes('instructor') || roles.includes('admin'))
    items.push({ to: '/studio/questions', label: 'Questions', icon: MessagesSquare });
  if (roles.includes('admin')) {
    items.push({ to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true });
    items.push({ to: '/admin/reviews', label: 'Approvals', icon: Inbox });
    items.push({ to: '/admin/orders', label: 'Orders', icon: Receipt });
  }
  return [...items, settings];
}

function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      title={item.label}
      className={({ isActive }) =>
        cn(
          'group relative flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors',
          'md:max-lg:justify-center md:max-lg:px-0',
          isActive ? 'bg-accent-soft text-ink' : 'text-muted hover:bg-surface-2 hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* The short colored bar marking the current page (from reference design 2). */}
          <span
            aria-hidden
            className={cn(
              'absolute top-2.5 bottom-2.5 -left-3 w-1 rounded-r-full bg-accent transition-opacity',
              isActive ? 'opacity-100' : 'opacity-0',
            )}
          />
          <Icon
            className={cn('size-5 shrink-0', isActive && 'text-accent-text')}
            strokeWidth={1.75}
            aria-hidden
          />
          <span className="md:max-lg:sr-only">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

function UserMenu() {
  const { data: user } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  if (!user) return null;

  const itemClass =
    'flex h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-ink outline-none data-[highlighted]:bg-surface-2';

  return (
    <Menu.Root>
      <Menu.Trigger
        // The spoken name starts with what's visible (the initials), so someone using voice
        // control can say "click AS" (WCAG 2.5.3, "Label in Name").
        aria-label={
          user.avatarUrl
            ? `Account menu for ${user.name}`
            : `${initialsOf(user.name)}: account menu for ${user.name}`
        }
        className="rounded-full ring-offset-2 ring-offset-bg transition hover:ring-2 hover:ring-line"
      >
        <Avatar name={user.name} imageUrl={user.avatarUrl} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-float data-[state=open]:animate-[menu-in_150ms_ease-out]"
        >
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
            <p className="truncate text-[13px] text-muted">{user.email}</p>
          </div>
          <Menu.Separator className="my-1 h-px bg-line" />
          <Menu.Item className={itemClass} onSelect={() => navigate('/settings/profile')}>
            <UserRound className="size-4 text-muted" aria-hidden /> Profile
          </Menu.Item>
          {!user.roles.includes('instructor') && (
            <Menu.Item className={itemClass} onSelect={() => navigate('/teach')}>
              <GraduationCap className="size-4 text-muted" aria-hidden /> Teach on Meridian
            </Menu.Item>
          )}
          <Menu.Item className={itemClass} onSelect={() => navigate('/wishlist')}>
            <Heart className="size-4 text-muted" aria-hidden /> Wishlist
          </Menu.Item>
          <Menu.Item className={itemClass} onSelect={() => navigate('/certificates')}>
            <Award className="size-4 text-muted" aria-hidden /> Certificates
          </Menu.Item>
          <Menu.Item className={itemClass} onSelect={() => navigate('/purchases')}>
            <Receipt className="size-4 text-muted" aria-hidden /> Purchases
          </Menu.Item>
          <Menu.Item className={itemClass} onSelect={() => navigate('/settings/account')}>
            <ShieldCheck className="size-4 text-muted" aria-hidden /> Account & security
          </Menu.Item>
          <Menu.Separator className="my-1 h-px bg-line" />
          <Menu.Item
            className={itemClass}
            onSelect={() =>
              logout.mutate(undefined, { onSettled: () => navigate('/', { replace: true }) })
            }
          >
            <LogOut className="size-4 text-muted" aria-hidden /> Sign out
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function AppLayout() {
  const navItems = useNavItems();
  const logout = useLogout();
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[88px_1fr] lg:grid-cols-[256px_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to content
      </a>

      {/* Sidebar: tablets and larger */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface px-3 py-5 md:flex">
        <Link
          to="/home"
          aria-label={`${APP_NAME} home`}
          className="mb-8 flex h-10 items-center px-3 md:max-lg:justify-center md:max-lg:px-0"
        >
          {/* Wrappers decide which version shows; the logo itself always displays. */}
          <span className="lg:hidden">
            <Logo showName={false} />
          </span>
          <span className="hidden lg:block">
            <Logo />
          </span>
        </Link>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => (
            <SidebarLink key={item.to} item={item} />
          ))}
        </nav>
        <div className="flex flex-col gap-1 border-t border-line pt-4 md:max-lg:items-center">
          <ThemeToggle variant="full" className="w-full rounded-xl md:max-lg:hidden" />
          <ThemeToggle className="lg:hidden" />
          <button
            type="button"
            title="Sign out"
            onClick={() =>
              logout.mutate(undefined, { onSettled: () => navigate('/', { replace: true }) })
            }
            className="flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink md:max-lg:size-10 md:max-lg:justify-center md:max-lg:px-0"
          >
            <LogOut className="size-[18px]" strokeWidth={1.75} aria-hidden />
            <span className="md:max-lg:sr-only">Sign out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col pb-20 md:pb-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line/70 bg-bg/85 px-5 backdrop-blur-md sm:px-8">
          <Link to="/home" aria-label={`${APP_NAME} home`} className="md:hidden">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle className="md:hidden" />
            <NotificationsBell />
            <UserMenu />
          </div>
        </header>

        <main id="main" className="flex-1 overflow-x-clip">
          <Outlet />
        </main>
      </div>

      {/* Bottom tab bar: phones */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        {baseNavItems
          .filter((item) => item.to !== '/wishlist' && item.to !== '/certificates')
          .map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold',
                    isActive ? 'text-accent-text' : 'text-muted',
                  )
                }
              >
                <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                {item.label}
              </NavLink>
            );
          })}
      </nav>
    </div>
  );
}
