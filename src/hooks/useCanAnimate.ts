import { useSyncExternalStore } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** The media query, or undefined where the browser has no matchMedia (old browsers, test environments). */
const getReducedMotionQuery = () =>
  typeof window.matchMedia === 'function' ? window.matchMedia(REDUCED_MOTION_QUERY) : undefined;

function subscribe(onChange: () => void) {
  const query = getReducedMotionQuery();
  query?.addEventListener('change', onChange);
  return () => {
    query?.removeEventListener('change', onChange);
  };
}

const getSnapshot = () => !getReducedMotionQuery()?.matches;

// The server draws nothing: the browser decides once it hydrates, so both render the same markup first
const getServerSnapshot = () => false;

/**
 * Whether the lamp may move: false on the server and while the visitor asks for reduced motion
 * (`prefers-reduced-motion: reduce`), which it follows live.
 */
export function useCanAnimate(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
