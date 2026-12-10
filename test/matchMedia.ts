import { vi } from 'vitest';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Makes the browser ask for reduced motion, or not: jsdom has no matchMedia of its own.
 * @returns a remote to change the setting later, as the visitor would in the settings of the system
 */
export function stubReducedMotion(reduce: boolean) {
  let matches = reduce;
  const listeners = new Set<EventListenerOrEventListenerObject>();

  vi.stubGlobal('matchMedia', (query: string) => {
    const mediaQueryList = {
      addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => {
        if (type === 'change') listeners.add(listener);
      },
      get matches() {
        return matches && query === REDUCED_MOTION_QUERY;
      },
      media: query,
      removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => {
        if (type === 'change') listeners.delete(listener);
      },
    };
    return mediaQueryList as unknown as MediaQueryList;
  });

  return {
    /** The number of change listeners still subscribed. */
    get listenerCount() {
      return listeners.size;
    },
    /** Changes the setting and fires `change` on the query, as the browser does. */
    set(next: boolean) {
      matches = next;
      const event = new Event('change');
      listeners.forEach((listener) => {
        if (typeof listener === 'function') listener(event);
        else listener.handleEvent(event);
      });
    },
  };
}
