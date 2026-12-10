import { button, levaStore, useControls } from 'leva';
import {
  DEFAULT_MOVEMENT_2D,
  DEFAULT_MOVEMENT_3D,
  type LavaLampBall,
  type LavaLampMode,
  type LavaLampProps,
  type MovementOptions,
} from 'react-lava-lamp';

import { getHueColor } from './colors.ts';
import {
  BALLS_SCHEMA,
  DEFAULT_VALUES,
  MAX_BALLS,
  MOVEMENT_2D_SCHEMA,
  MOVEMENT_3D_SCHEMA,
  PAGE_SCHEMA,
  readMovement,
  RENDERING_2D_SCHEMA,
  RENDERING_3D_SCHEMA,
} from './schema.ts';

type Values = Record<string, unknown>;

/** Sent on window by the "copy props as JSX" button. */
export const COPY_EVENT = 'lava-lamp-demo:copy';

const setCount = (change: number) => {
  const count = Number(levaStore.get('Balls.count'));
  levaStore.setValueAtPath('Balls.count', Math.min(Math.max(count + change, 1), MAX_BALLS), false);
};

/** The options of the movement that differ from the defaults: the lamp gets only those, as a page would write it. */
function movementOverrides(movement: MovementOptions, defaults: Readonly<MovementOptions>) {
  const overrides = Object.fromEntries(
    Object.entries(movement).filter(([option, value]) => value !== defaults[option as keyof MovementOptions]),
  ) as Partial<MovementOptions>;
  return Object.keys(overrides).length > 0 ? overrides : undefined;
}

/** A value, or undefined when it is the default: the props then show only what the panel changed. */
const changed = <T>(value: T, path: string): T | undefined => (value === DEFAULT_VALUES[path] ? undefined : value);

/** The values of the Balls folder, but the per-ball colors (ball0, ball1…). */
type BallsValues = {
  baseColor: string;
  colorMode: 'hue' | 'perBall';
  count: number;
  hueVariation: number;
  size2d: number;
  spawnMode: NonNullable<LavaLampBall['spawnMode']>;
  strength: number;
  subtract: number;
};

function toBalls(values: BallsValues & Values): LavaLampBall[] {
  const { baseColor, colorMode, count, hueVariation, size2d, spawnMode, strength, subtract } = values;
  return Array.from({ length: count }, (_, index) => ({
    color: colorMode === 'hue' ? getHueColor(baseColor, hueVariation, index) : String(values[`ball${index}`]),
    ...(size2d > 0 && { size: size2d }),
    ...(spawnMode !== 'inside' && { spawnMode }),
    ...(strength !== DEFAULT_VALUES['Balls.strength'] && { strength }),
    ...(subtract !== DEFAULT_VALUES['Balls.subtract'] && { subtract }),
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

  const props: LavaLampProps = {
    balls: toBalls(balls),
    blur: changed(rendering2D.blur, '2D rendering.blur'),
    dpr: rendering3D.dprMax === 1.5 ? undefined : [Math.min(1, rendering3D.dprMax), rendering3D.dprMax],
    environment: rendering3D.environment === 'none' ? false : undefined,
    fogColor: rendering3D.fog ? rendering3D.fogColor : undefined,
    lightColor: changed(rendering3D.lightColor, '3D rendering.lightColor'),
    mode: page.mode === 'auto' ? undefined : (page.mode as LavaLampMode),
    movement3d: movementOverrides(readMovement(movement3D, '3d'), DEFAULT_MOVEMENT_3D),
    movement2d: movementOverrides(readMovement(movement2D, '2d'), DEFAULT_MOVEMENT_2D),
    parallax: rendering3D.parallax
      ? rendering3D.pointer === 0.1 && rendering3D.gyroscope === 1
        ? undefined
        : { gyroscope: rendering3D.gyroscope, pointer: rendering3D.pointer }
      : false,
    resolution: changed(rendering3D.resolution, '3D rendering.resolution'),
    roughness: changed(rendering3D.roughness, '3D rendering.roughness'),
    shadow: rendering3D.shadow
      ? rendering3D.shadowColor === '#251005' && rendering3D.shadowOpacity === 0.25
        ? undefined
        : { color: rendering3D.shadowColor, opacity: rendering3D.shadowOpacity }
      : false,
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
