import { lazy, Suspense } from 'react';

import type { LavaLamp3DProps, LavaLampProps } from '../../types.js';

import { useCanAnimate } from '../../hooks/useCanAnimate.js';
import { CONTAINER_STYLE } from '../../utils/containerStyle.js';
import { canUseWebGL } from '../../utils/webgl.js';
import ErrorBoundary from '../ErrorBoundary/index.js';
import { LavaLamp2D } from '../LavaLamp2D/index.js';

// three.js is far bigger than the rest: a page that draws in 2D never downloads it
const Scene3D = lazy(() => import('../Scene3D/index.js'));

/** U, when T has the keys of U and no other; never otherwise. */
type SameKeys<T, U> = [Exclude<keyof T, keyof U> | Exclude<keyof U, keyof T>] extends [never] ? U : never;

/**
 * A transparent lava lamp that fills its positioned parent: in 3D (three.js marching cubes) when the browser has
 * WebGL 2, in 2D (CSS blobs and an SVG goo filter) otherwise, when the 3D code fails to load or when the scene throws.
 * It draws nothing on the server and while the visitor asks for reduced motion (`prefers-reduced-motion: reduce`).
 *
 * @example
 * <div style={{ position: 'fixed', inset: 0, zIndex: -1, background: '#f6efe6' }}>
 *   <LavaLamp balls={[{ color: '#e8630a' }, { color: '#f2a65a' }]} />
 * </div>
 */
export function LavaLamp({ balls, blur, className, mode = 'auto', movement2d, style, ...rest }: LavaLampProps) {
  const canAnimate = useCanAnimate();
  // the rest is the 3D props, exactly: a new prop of the lamp is taken above, or is one of LavaLamp3DProps
  const scene3DProps: SameKeys<typeof rest, LavaLamp3DProps> = rest;

  const renderLamp = () => {
    const lavaLamp2D = <LavaLamp2D balls={balls} blur={blur} movement={movement2d} />;
    if (mode === '2d' || (mode === 'auto' && !canUseWebGL())) return lavaLamp2D;
    return (
      // a new mode tries again a scene that threw; a chunk that failed to load stays in 2D until the page reloads,
      // as React.lazy keeps the rejected import
      <ErrorBoundary fallback={lavaLamp2D} key={mode}>
        <Suspense fallback={null}>
          <Scene3D balls={balls} {...scene3DProps} />
        </Suspense>
      </ErrorBoundary>
    );
  };

  return (
    <div className={className} style={{ ...CONTAINER_STYLE, ...style }}>
      {canAnimate && renderLamp()}
    </div>
  );
}
