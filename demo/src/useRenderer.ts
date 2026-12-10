import { type RefObject, useEffect, useState } from 'react';

/** The renderer that draws the lamp, or nothing (reduced motion, or the 3D code still loading). */
export type Renderer = '2D' | '3D' | 'nothing';

/** Which renderer the lamp ended up with, read from its markup: a canvas in 3D, an SVG filter in 2D. */
export function useRenderer(lampRef: RefObject<HTMLElement | null>): Renderer {
  const [renderer, setRenderer] = useState<Renderer>('nothing');

  useEffect(
    function watchTheLamp() {
      const lamp = lampRef.current;
      if (!lamp) return undefined;
      const read = () => {
        setRenderer(lamp.querySelector('canvas') ? '3D' : lamp.querySelector('filter') ? '2D' : 'nothing');
      };
      read();
      const observer = new MutationObserver(read);
      observer.observe(lamp, { childList: true, subtree: true });
      return function stopWatching() {
        observer.disconnect();
      };
    },
    [lampRef],
  );

  return renderer;
}
