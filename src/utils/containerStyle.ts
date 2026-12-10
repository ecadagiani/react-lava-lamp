import type { CSSProperties } from 'react';

/** The lamp fills its positioned parent, transparent, and lets the clicks through to the page. */
export const CONTAINER_STYLE: CSSProperties = {
  inset: 0,
  overflow: 'hidden',
  pointerEvents: 'none',
  position: 'absolute',
};
