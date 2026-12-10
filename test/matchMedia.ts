import { vi } from 'vitest';

/** Makes the browser ask for reduced motion, or not: jsdom has no matchMedia of its own. */
export function stubReducedMotion(reduce: boolean): void {
  vi.stubGlobal('matchMedia', (query: string): Partial<MediaQueryList> => ({
    addEventListener: () => undefined,
    matches: reduce && query === '(prefers-reduced-motion: reduce)',
    media: query,
    removeEventListener: () => undefined,
  }));
}
