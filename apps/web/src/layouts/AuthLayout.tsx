import { CheckCircle2 } from 'lucide-react';
import { Link, Outlet } from 'react-router';
import { APP_NAME } from '@meridian/shared';
import { Logo } from '../components/ui/logo';
import { ThemeToggle } from '../features/theme/ThemeToggle';
import { AuthPanelArt } from './AuthPanelArt';

const promises = [
  'Every course is reviewed before it is published',
  'A focused lesson player that remembers where you stopped',
  'Progress you can see, and a certificate when you finish',
];

/**
 * The frame for sign-in, sign-up and password pages: the form on one side, a calm brand
 * panel on the other (hidden on small screens, where the form needs all the space).
 */
export function AuthLayout() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,520px)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <Link to="/" aria-label={`${APP_NAME} home`} className="rounded-lg">
            <Logo />
          </Link>
          <ThemeToggle />
        </header>
        <main id="main" className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[400px]">
            <Outlet />
          </div>
        </main>
      </div>

      <aside className="relative m-3 hidden overflow-hidden rounded-[28px] bg-linear-to-br from-feature-from to-feature-to p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="absolute -top-24 -right-24 size-80 rounded-full bg-accent/25 blur-3xl"
        />
        <div className="relative -mx-4 mt-4">
          <AuthPanelArt />
        </div>
        <div className="relative">
          <p className="text-[13px] font-semibold tracking-wide text-accent uppercase">
            {APP_NAME}
          </p>
          <p className="mt-4 text-3xl leading-tight font-bold tracking-tight text-balance">
            A calm place to learn practical skills.
          </p>
          <ul className="mt-8 space-y-4">
            {promises.map((text) => (
              <li key={text} className="flex gap-3 text-[15px] text-white/80">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
