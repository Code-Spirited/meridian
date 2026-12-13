import { useEffect } from 'react';
import { APP_NAME } from '@meridian/shared';

/** Sets the browser tab title: "Explore · Meridian", or just "Meridian". */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}
