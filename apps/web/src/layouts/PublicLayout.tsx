import { m } from 'motion/react';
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
        <div className="container-wide flex h-16 items-center justify-between">
          <Link to="/" aria-label={`${APP_NAME} home`} className="rounded-lg">
            <Logo nameClassName="max-[420px]:hidden" />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            {[
              { to: '/', label: 'Home', end: true },
              { to: '/courses', label: 'Courses', end: false },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'relative rounded-lg px-2.5 py-2 text-[15px] font-medium transition-colors hover:text-ink sm:px-3.5',
                    isActive ? 'text-ink' : 'text-muted',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {/* One shared underline that glides to the active item (Motion layoutId). */}
                    {isActive && (
                      <m.span
                        layoutId="public-nav-underline"
                        aria-hidden
                        className="absolute inset-x-2.5 -bottom-[13px] h-0.5 rounded-full bg-brand-gradient sm:inset-x-3.5"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
            <span aria-hidden className="mx-2 h-5 w-px bg-line max-sm:hidden" />
            <ThemeToggle />
            {!isPending &&
              (user ? (
                <Link to="/home" className={cn(buttonStyles('primary', 'sm'), 'ml-1 sm:ml-2')}>
                  My Dashboard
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

      <main id="main" className="flex-1 overflow-x-clip">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface-2">
        <div className="container-wide grid gap-10 py-14 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              Short lessons, quizzes that explain every answer, and certificates you can share.
              Learn something new today.
            </p>
          </div>
          <nav aria-label="Learn">
            <p className="eyebrow text-muted">Learn</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/courses" className="text-ink hover:text-accent-text">
                  All courses
                </Link>
              </li>
              <li>
                <Link to="/courses?price=free" className="text-ink hover:text-accent-text">
                  Free courses
                </Link>
              </li>
            </ul>
          </nav>
          <nav aria-label="Account">
            <p className="eyebrow text-muted">Account</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {user ? (
                <li>
                  <Link to="/home" className="text-ink hover:text-accent-text">
                    My dashboard
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link to="/signup" className="text-ink hover:text-accent-text">
                      Create a free account
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="text-ink hover:text-accent-text">
                      Sign in
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
        </div>
        <div className="border-t border-line">
          <div className="container-wide flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[12px] text-muted">
              <span>
                © {new Date().getFullYear()} {APP_NAME}
              </span>
              <Link to="/privacy" className="hover:text-ink hover:underline">
                Privacy
              </Link>
              <Link to="/terms" className="hover:text-ink hover:underline">
                Terms
              </Link>
            </p>
            <SystemStatus />
          </div>
        </div>
      </footer>
    </div>
  );
}
