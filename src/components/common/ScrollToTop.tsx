import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Resets window scroll position to the top whenever the route pathname changes. */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}
