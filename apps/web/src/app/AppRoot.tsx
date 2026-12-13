import { Outlet, ScrollRestoration } from 'react-router';

/**
 * The outermost route. It owns scroll handling for the whole app:
 * - new page → start at the top;
 * - Back/Forward → return to where you were.
 * On a fresh page load React Router gives every page the same key ("default"), which would
 * restore the PREVIOUS page's scroll position; using the address instead fixes that.
 */
export function AppRoot() {
  return (
    <>
      <Outlet />
      <ScrollRestoration
        getKey={(location) =>
          location.key === 'default' ? location.pathname + location.search : location.key
        }
      />
    </>
  );
}
