import type { CSSProperties } from 'react';

import { useId, useRef } from 'react';

import type { LavaLamp2DProps, LavaLampBall } from '../../types.js';

import { useCanAnimate } from '../../hooks/useCanAnimate.js';
import { DEFAULT_BALLS, getDefaultSize2D } from '../../utils/balls.js';
import { CONTAINER_STYLE } from '../../utils/containerStyle.js';
import { DEFAULT_MOVEMENT_2D, DEFAULT_RENDER_2D, withDefaults } from '../../utils/defaults.js';
import { useBallsMovement2D } from './useBallsMovement2D.js';

// largely inspired by https://github.com/404ryannotfound
// https://codepen.io/404ryannotfound/pen/gOpXpMM

const WOBBLE_ANIMATION = 'react-lava-lamp-wobble';
const WOBBLE_KEYFRAMES = `@keyframes ${WOBBLE_ANIMATION} {
  50% { border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%; }
  100% { border-radius: 38% 52% 75% 36% / 50% 40% 50% 60%; }
}`;
/** The seconds of a wobble of the blob's outline. */
const WOBBLE_SPEED = 5;

/**
 * The color matrix of the goo filter: it keeps the colors, and turns the alpha of the blurred blobs into
 * alpha × 18 − 7. A pixel under about 0.39 opacity (7 / 18) vanishes, one over about 0.44 (8 / 18) is solid: a sharp
 * threshold. Where the blurred edges of two blobs overlap, their alpha adds up past it, and they merge into one outline.
 */
const GOO_COLOR_MATRIX = '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7';

const blobStyle = (ball: LavaLampBall, index: number): CSSProperties => {
  const size = ball.size ?? getDefaultSize2D(index);
  return {
    animation: `${WOBBLE_ANIMATION} ${WOBBLE_SPEED}s ease-in-out alternate infinite`,
    background: ball.color2d ?? ball.color,
    borderRadius: '50%',
    height: size,
    position: 'absolute',
    transform: 'translate(-50%, -50%)',
    width: size,
  };
};

/**
 * The 2D lava lamp: CSS blobs melted together by an SVG goo filter (a blur, then a sharp alpha threshold).
 * Light, without three.js: `LavaLamp` draws it when the browser cannot draw the 3D scene.
 * It draws nothing on the server and while the visitor asks for reduced motion.
 */
export function LavaLamp2D({
  balls = DEFAULT_BALLS,
  blur = DEFAULT_RENDER_2D.blur,
  className,
  movement,
  style,
}: LavaLamp2DProps) {
  const canAnimate = useCanAnimate();
  // one filter per lamp: two lamps on a page must not share an id. useId gives colons, which url() does not like
  const filterId = `react-lava-lamp-goo-${useId().replace(/[^\w-]/g, '')}`;
  const blobsRef = useRef<(HTMLDivElement | null)[]>([]);
  useBallsMovement2D(balls, withDefaults(movement, DEFAULT_MOVEMENT_2D), blobsRef, canAnimate);

  return (
    <div className={className} style={{ ...CONTAINER_STYLE, ...style }}>
      {canAnimate && (
        <>
          {/* React hoists it to the head, once for every lamp of the page */}
          <style href={WOBBLE_ANIMATION} precedence="default">
            {WOBBLE_KEYFRAMES}
          </style>
          <div style={{ filter: `url(#${filterId})`, inset: 0, position: 'absolute' }}>
            {balls.map((ball, index) => (
              <div
                key={index}
                ref={(element) => {
                  blobsRef.current[index] = element;
                }}
                style={blobStyle(ball, index)}
              />
            ))}
          </div>
          <svg aria-hidden="true" height="0" style={{ position: 'absolute' }} width="0">
            <defs>
              <filter id={filterId}>
                <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation={blur} />
                <feColorMatrix in="blur" mode="matrix" result="goo" values={GOO_COLOR_MATRIX} />
                <feBlend in="SourceGraphic" in2="goo" />
              </filter>
            </defs>
          </svg>
        </>
      )}
    </div>
  );
}
