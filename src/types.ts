import type { CSSProperties } from 'react';

import type { MovementOptions, SpawnMode } from './utils/metaBallMovement.js';

export type { AxisRange, MovementOptions, SceneEdges, SpawnMode } from './utils/metaBallMovement.js';
export type { Vector3Like } from './utils/vector3.js';

/** A ball of the lava lamp. */
export type LavaLampBall = {
  /** A CSS color. */
  color: string;
  /**
   * 2D only: the color of the blob, in place of `color`. The goo filter melts blobs of different colors with sharp
   * seams: give the blobs one color in 2D, and keep the varied colors for the 3D balls. Default: `color`.
   */
  color2d?: string | undefined;
  /** 2D only: the width and height of the blob, in pixels. Default: between 100 and 300, varied by the ball's index. */
  size?: number | undefined;
  /** Where the ball appears. Default: `'inside'`. */
  spawnMode?: SpawnMode | undefined;
  /** 3D only: the size of the ball in the marching cubes field. Default: `0.4`. */
  strength?: number | undefined;
  /** 3D only: how fast the ball's field fades; higher is a smaller, sharper ball. Default: `15`. */
  subtract?: number | undefined;
};

/** Which renderer draws the lamp. */
export type LavaLampMode = '2d' | '3d' | 'auto';

/** The soft shadow the balls cast on the floor: transparent by default, opaque with `ground`. */
export type ShadowOptions = {
  /** A CSS color. Default: `'#251005'`. */
  color?: string | undefined;
  /** 0-1. Default: `0.25`. */
  opacity?: number | undefined;
};

/** How far the camera follows the pointer (desktop) or the tilt of the device (phone). */
export type ParallaxOptions = {
  /** Default: `1`. */
  gyroscope?: number | undefined;
  /** Default: `0.1`. */
  pointer?: number | undefined;
};

/** The props of `LavaLamp2D`. `LavaLamp` takes them too, but names `movement` `movement2d`. */
export type LavaLamp2DProps = {
  /** The balls to draw. Default: three balls (indianred, skyblue, teal), each spawned anywhere inside the edges. */
  balls?: readonly LavaLampBall[] | undefined;
  /** 2D: the `stdDeviation` of the blur of the goo filter: higher melts the blobs together more. Default: `10`. */
  blur?: number | undefined;
  /** Added to the container, which fills its positioned parent (`position: absolute; inset: 0`). */
  className?: string | undefined;
  /** Overrides of the 2D movement, merged over `DEFAULT_MOVEMENT_2D`. */
  movement?: Partial<MovementOptions> | undefined;
  /** Merged over the style of the container. */
  style?: CSSProperties | undefined;
};

/**
 * The props of the 3D scene alone, that `LavaLamp` hands down to it with `balls`: the one list of them, so the
 * props of the lamp and those of the scene cannot drift apart.
 */
export type LavaLamp3DProps = {
  /** 3D: the device pixel ratio of the canvas, or its [min, max] range. Default: `[1, 1.5]`. */
  dpr?: number | readonly [number, number] | undefined;
  /**
   * 3D: the environment that lights the balls and shows in their reflections, with the lights: the URL of an
   * equirectangular `.hdr` (or `.exr`) image, or `false` for the lights alone (the balls look darker).
   * Default: a neutral studio light, built in (three's RoomEnvironment): nothing to download.
   */
  environment?: false | string | undefined;
  /** 3D: a CSS color for a distance fog (near 5, far 60), usually the color of the page. Default: no fog. */
  fogColor?: string | undefined;
  /**
   * 3D: a CSS color that makes the floor under the balls opaque, of that color, lit by the scene and faded by the fog:
   * a soft horizon line. Usually the color of the page, with `fogColor`. Default: `false`: the floor is transparent and
   * only carries the shadow of the balls (a shadow catcher).
   */
  ground?: false | string | undefined;
  /** 3D: the color of the lights. Default: `'#ffffff'`. */
  lightColor?: string | undefined;
  /** Overrides of the 3D movement, merged over `DEFAULT_MOVEMENT_3D`. */
  movement3d?: Partial<MovementOptions> | undefined;
  /** 3D: the camera follows the pointer or the tilt of the phone. `false` to keep it still. Default: `true`. */
  parallax?: boolean | ParallaxOptions | undefined;
  /** 3D: the size of the marching cubes grid; higher is smoother and slower. Default: `100`, `60` on mobile. */
  resolution?: number | undefined;
  /** 3D: the roughness of the balls' material, 0 (glossy) to 1 (matte). Default: `1`. */
  roughness?: number | undefined;
  /** 3D: the soft shadow the balls cast on the floor, transparent or `ground`. `false` to remove it. Default: `true`. */
  shadow?: boolean | ShadowOptions | undefined;
};

/** The props of the lava lamp: those of `LavaLamp2D` (its `movement` named `movement2d`), and those of the 3D scene. */
export type LavaLampProps = Omit<LavaLamp2DProps, 'movement'> &
  LavaLamp3DProps & {
    /**
     * `'auto'` draws in 3D when the browser has WebGL 2, in 2D otherwise. `'3d'` skips the WebGL check. `'2d'` never
     * downloads the 3D code. In `'auto'` and `'3d'`, the lamp falls back to 2D when the 3D code fails to load or throws.
     * Default: `'auto'`.
     */
    mode?: LavaLampMode | undefined;
    /** Overrides of the 2D movement, merged over `DEFAULT_MOVEMENT_2D`: the `movement` of `LavaLamp2D`. */
    movement2d?: LavaLamp2DProps['movement'];
  };
