import { HomePage } from './HomePage';

/** "/" is the public home page, for everyone: signed-in people reach their dashboard from it. */
export function RootRoute() {
  return <HomePage />;
}
