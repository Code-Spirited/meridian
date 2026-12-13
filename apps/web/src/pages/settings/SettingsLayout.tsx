import { NavLink, Outlet } from 'react-router';
import { cn } from '../../lib/cn';

const tabs = [
  { to: '/settings/profile', label: 'Profile' },
  { to: '/settings/account', label: 'Account & security' },
];

export function SettingsLayout() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-ink">Settings</h1>
      <nav aria-label="Settings" className="mt-6 flex gap-1 border-b border-line">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              cn(
                '-mb-px border-b-2 px-4 py-3 text-sm font-semibold transition-colors',
                isActive
                  ? 'border-accent text-ink'
                  : 'border-transparent text-muted hover:text-ink',
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}

export function SettingsCard({
  title,
  description,
  children,
  tone = 'default',
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  tone?: 'default' | 'danger';
}) {
  return (
    <section
      className={cn(
        'rounded-card bg-surface p-6 shadow-card sm:p-8',
        tone === 'danger' && 'border border-danger/25',
      )}
      aria-labelledby={`${title}-title`}
    >
      <h2
        id={`${title}-title`}
        className={cn(
          'text-lg font-bold tracking-tight',
          tone === 'danger' ? 'text-danger' : 'text-ink',
        )}
      >
        {title}
      </h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
