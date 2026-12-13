import { Link, NavLink, Outlet } from 'react-router';
import { APP_NAME } from '@meridian/shared';
import { buttonStyles } from '../components/ui/button';
import { Logo } from '../components/ui/logo';
import { useMe } from '../features/auth/auth.api';
import { SystemStatus } from '../features/system/SystemStatus';
import { ThemeToggle } from '../features/theme/ThemeToggle';
import { cn } from '../lib/cn';

/**
 * The frame for visitors (ARCHITECTURE.md §6): top bar, page content, footer.
 * Navigation links are added as their pages are built, so no link ever leads nowhere.
 */
export function PublicLayout() {
  const { data: user, isPending } = useMe();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-line/70 bg-bg/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label={`${APP_NAME} home`} className="rounded-lg">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                cn(
                  'rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-surface-2',
                  isActive ? 'text-ink' : 'text-muted',
                )
              }
            >
              Explore
            </NavLink>
            {import.meta.env.DEV && (
              <NavLink
                to="/design"
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-4 py-2 text-sm font-medium transition-colors hover:bg-surface-2 max-md:hidden',
                    isActive ? 'text-ink' : 'text-muted',
                  )
                }
              >
                Design system
              </NavLink>
            )}
            <ThemeToggle />
            {!isPending &&
              (user ? (
                <Link to="/home" className={cn(buttonStyles('primary', 'sm'), 'ml-2')}>
                  Go to my home
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className={cn(buttonStyles('ghost', 'sm'), 'ml-1 max-sm:hidden')}
                  >
                    Sign in
                  </Link>
                  <Link to="/signup" className={cn(buttonStyles('primary', 'sm'), 'ml-1')}>
                    Sign up
                  </Link>
                </>
              ))}
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-[13px] text-muted">
            © {new Date().getFullYear()} {APP_NAME}
          </p>
          <SystemStatus />
        </div>
      </footer>
    </div>
  );
}
