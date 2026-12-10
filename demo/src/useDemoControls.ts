import { button, levaStore, useControls } from 'leva';
import { useEffect, useRef } from 'react';
import { DEFAULT_RENDER_3D, type LavaLampBall, type LavaLampMode, type LavaLampProps } from 'react-lava-lamp';

import { getHueColor } from './colors.ts';
import {
  BALLS_SCHEMA,
  changed,
  DEFAULT_VALUES,
  MAX_BALLS,
  MOVEMENT_2D_SCHEMA,
  MOVEMENT_3D_SCHEMA,
  PAGE_SCHEMA,
  readMovement,
  RENDERING_2D_SCHEMA,
  RENDERING_3D_SCHEMA,
  toggled,
} from './schema.ts';

type Values = Record<string, unknown>;

/** Sent on window by the "copy props as JSX" button. */
export const COPY_EVENT = 'lava-lamp-demo:copy';

/** The inputs that take the page color, until the visitor changes them. */
const PAGE_COLORED = ['3D rendering.fogColor', '3D rendering.groundColor'];

const setCount = (change: number) => {
  const count = Number(levaStore.get('Balls.count'));
  levaStore.setValueAtPath('Balls.count', Math.min(Math.max(count + change, 1), MAX_BALLS), false);
};

/** The values of the Balls folder, but the per-ball colors (ball0, ball1…). */
type BallsValues = {
  baseColor: string;
  colorMode: 'hue' | 'perBall';
  count: number;
  hueVariation: number;
  singleColor2d: boolean;
  size2d: number;
  spawnMode: NonNullable<LavaLampBall['spawnMode']>;
  strength: number;
  subtract: number;
};

function toBalls(values: BallsValues & Values): LavaLampBall[] {
  const { baseColor, colorMode, count, hueVariation, singleColor2d, size2d, spawnMode, strength, subtract } = values;
  const colorOf = (index: number) =>
    colorMode === 'hue' ? getHueColor(baseColor, hueVariation, index) : String(values[`ball${index}`]);
  const color2d = colorMode === 'hue' ? baseColor : colorOf(0);
  // the options left at their default stay undefined: the copied code leaves them out
  return Array.from({ length: count }, (_, index) => ({
    color: colorOf(index),
    color2d: singleColor2d && color2d !== colorOf(index) ? color2d : undefined,
    size: changed(size2d, 'Balls.size2d'),
    spawnMode: changed(spawnMode, 'Balls.spawnMode'),
    strength: changed(strength, 'Balls.strength'),
    subtract: changed(subtract, 'Balls.subtract'),
  }));
}

/**
 * The leva panel of the demo, and the props of the lamp it sets. Only the values that differ from the defaults of
 * the library become props.
 */
export function useDemoControls() {
  const page = useControls('Page', PAGE_SCHEMA, { order: 0 });
  const balls = useControls(
    'Balls',
    {
      ...BALLS_SCHEMA,
      'add ball': button(() => {
        setCount(1);
      }),
      'remove ball': button(() => {
        setCount(-1);
      }),
    },
    { order: 1 },
  ) as unknown as BallsValues & Values;
  const rendering3D = useControls('3D rendering', RENDERING_3D_SCHEMA, { collapsed: true, order: 2 });
  const movement3D = useControls('Movement 3D', MOVEMENT_3D_SCHEMA, { collapsed: true, order: 3 }) as Values;
  const rendering2D = useControls('2D rendering', RENDERING_2D_SCHEMA, { collapsed: true, order: 4 });
  const movement2D = useControls('Movement 2D', MOVEMENT_2D_SCHEMA, { collapsed: true, order: 5 }) as Values;

  // the floor fades into the fog: turning it on turns the fog on (which can then be turned off)
  const { ground } = rendering3D;
  useEffect(
    function turnTheFogOnWithTheGround() {
      if (ground) levaStore.setValueAtPath('3D rendering.fog', true, false);
    },
    [ground],
  );

  // the fog and the floor blend into the page: they follow its color, unless they were given another one
  const backgroundRef = useRef(page.background);
  useEffect(
    function followThePageColor() {
      const previous = backgroundRef.current;
      if (previous === page.background) return;
      backgroundRef.current = page.background;
      for (const path of PAGE_COLORED) {
        if (levaStore.get(path) === previous) levaStore.setValueAtPath(path, page.background, false);
      }
    },
    [page.background],
  );

  const dprMax = changed(rendering3D.dprMax, '3D rendering.dprMax');
  const props: LavaLampProps = {
    balls: toBalls(balls),
    blur: changed(rendering2D.blur, '2D rendering.blur'),
    dpr: dprMax === undefined ? undefined : [Math.min(DEFAULT_RENDER_3D.dpr[0], dprMax), dprMax],
    environment: changed(rendering3D.environment, '3D rendering.environment') === 'none' ? false : undefined,
    fogColor: changed(rendering3D.fog, '3D rendering.fog') ? rendering3D.fogColor : undefined,
    ground: changed(rendering3D.ground, '3D rendering.ground') ? rendering3D.groundColor : undefined,
    lightColor: changed(rendering3D.lightColor, '3D rendering.lightColor'),
    // not changed(): the panel starts at the mode of the URL, the lamp at 'auto'
    mode: page.mode === 'auto' ? undefined : (page.mode as LavaLampMode),
    movement2d: readMovement(movement2D, 'Movement 2D'),
    movement3d: readMovement(movement3D, 'Movement 3D'),
    parallax: toggled(rendering3D.parallax, {
      gyroscope: changed(rendering3D.gyroscope, '3D rendering.gyroscope'),
      pointer: changed(rendering3D.pointer, '3D rendering.pointer'),
    }),
    resolution: changed(rendering3D.resolution, '3D rendering.resolution'),
    roughness: changed(rendering3D.roughness, '3D rendering.roughness'),
    shadow: toggled(rendering3D.shadow, {
      color: changed(rendering3D.shadowColor, '3D rendering.shadowColor'),
      opacity: changed(rendering3D.shadowOpacity, '3D rendering.shadowOpacity'),
    }),
  };

  useControls(
    {
      // leva keeps the callback of the first render: the page, which has the latest props, copies them
      'copy props as JSX': button(() => {
        window.dispatchEvent(new Event(COPY_EVENT));
      }),
      reset: button(() => {
        levaStore.set(DEFAULT_VALUES, false);
      }),
    },
    { order: -1 },
  );
  return { background: page.background, props };
}
