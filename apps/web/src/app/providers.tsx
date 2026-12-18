import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { meQueryKey } from '../features/auth/auth.api';
import { ThemeProvider, useTheme } from '../features/theme/ThemeProvider';
import { onSessionExpired } from '../lib/api';

/** When a login can no longer be refreshed, forget the user: protected pages then ask to sign in. */
function SessionWatcher() {
  const queryClient = useQueryClient();
  useEffect(
    () => onSessionExpired(() => queryClient.setQueryData(meQueryKey, null)),
    [queryClient],
  );
  return null;
}

/** Small confirmation messages ("Profile saved"), styled to match the current theme. */
function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme}
      position="bottom-center"
      offset={88}
      toastOptions={{
        className: '!rounded-2xl !border-line !bg-surface !text-ink !shadow-float !font-sans',
      }}
    />
  );
}

/** Wraps the app with the shared services every page can use. */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {/* Animations (Motion): only the small "DOM animation" feature set is loaded, and
            people who ask their device for reduced motion get instant changes instead. */}
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="user">
            <SessionWatcher />
            {children}
            <ThemedToaster />
          </MotionConfig>
        </LazyMotion>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
