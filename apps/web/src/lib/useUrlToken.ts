import { useState } from 'react';

/**
 * Reads ?token=… from the address once, then removes it from the address bar.
 * A secret in the address could leak through browser history, screenshots or shared links.
 */
export function useUrlToken(): string | null {
  const [token] = useState(() => {
    const url = new URL(window.location.href);
    const value = url.searchParams.get('token');
    if (value) {
      url.searchParams.delete('token');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
    return value;
  });
  return token;
}
