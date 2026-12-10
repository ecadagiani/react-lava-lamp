import { DEFAULT_MOVEMENT_2D, DEFAULT_MOVEMENT_3D, type MovementOptions } from 'react-lava-lamp';

import { getPaletteColor } from './colors.ts';
import { URL_OPTIONS } from './params.ts';

/** The leva folders and their inputs. Every key is unique across the panel, as leva requires. */

export const MAX_BALLS = 24;
const IS_MOBILE = /Mobi|Android/i.test(navigator.userAgent);

export const PAGE_SCHEMA = {
  background: { label: 'page color', value: '#f6f1ea' },
  mode: { options: ['auto', '3d', '2d'] as const, value: URL_OPTIONS.mode ?? 'auto' },
};

export const BALLS_SCHEMA = {
  count: { max: MAX_BALLS, min: 1, step: 1, value: URL_OPTIONS.balls ?? 8 },
  colorMode: { label: 'colors', options: { 'one hue, varied': 'hue', 'per ball': 'perBall' }, value: 'hue' },
  baseColor: { label: 'base color', render: isHueMode, value: '#e86a5f' },
  hueVariation: { label: 'hue variation', max: 180, min: 0, render: isHueMode, step: 1, value: 40 },
  ...Object.fromEntries(
    Array.from({ length: MAX_BALLS }, (_, index) => [
      `ball${index}`,
      { label: `ball ${index + 1}`, render: isBallShown(index), value: getPaletteColor(index) },
    ]),
  ),
  strength: { hint: '3D: the size of the balls', max: 1.2, min: 0.05, step: 0.01, value: 0.4 },
  subtract: { hint: '3D: higher is a smaller, sharper ball', max: 40, min: 2, step: 0.5, value: 15 },
  size2d: {
    hint: '2D: the size of the blobs, in px (0: varied)',
    label: 'size (2D)',
    max: 600,
    min: 0,
    step: 10,
    value: 0,
  },
  spawnMode: { label: 'spawn mode', options: ['inside', 'center', 'outside'] as const, value: 'inside' },
};

function isHueMode(get: (path: string) => unknown) {
  return get('Balls.colorMode') === 'hue';
}

function isBallShown(index: number) {
  return (get: (path: string) => unknown) => get('Balls.colorMode') === 'perBall' && Number(get('Balls.count')) > index;
}

export const RENDERING_3D_SCHEMA = {
  resolution: { max: 160, min: 20, step: 2, value: IS_MOBILE ? 60 : 100 },
  roughness: { max: 1, min: 0, step: 0.01, value: 1 },
  lightColor: { label: 'light color', value: '#ffffff' },
  environment: { options: { 'studio (built in)': 'studio', none: 'none' }, value: 'studio' },
  fog: false,
  fogColor: {
    label: 'fog color',
    render: (get: (path: string) => unknown) => get('3D rendering.fog') === true,
    value: '#f6f1ea',
  },
  shadow: true,
  shadowColor: { label: 'shadow color', render: isShadowOn, value: '#251005' },
  shadowOpacity: { label: 'shadow opacity', max: 1, min: 0, render: isShadowOn, step: 0.01, value: 0.25 },
  parallax: true,
  pointer: { max: 1, min: 0, render: isParallaxOn, step: 0.01, value: 0.1 },
  gyroscope: { max: 3, min: 0, render: isParallaxOn, step: 0.05, value: 1 },
  dprMax: {
    hint: 'the highest device pixel ratio of the canvas',
    label: 'max dpr',
    max: 3,
    min: 0.5,
    step: 0.25,
    value: 1.5,
  },
};

function isShadowOn(get: (path: string) => unknown) {
  return get('3D rendering.shadow') === true;
}

function isParallaxOn(get: (path: string) => unknown) {
  return get('3D rendering.parallax') === true;
}

export const RENDERING_2D_SCHEMA = {
  blur: { max: 40, min: 0, step: 1, value: 10 },
};

type NumberOption = Exclude<keyof MovementOptions, 'center' | 'clampToEdges' | 'edges'>;
/** The range of a number in the panel: [min, max, step], in units of 10^exponent. */
type NumberRange = { exponent: number; range: [number, number, number] };

/**
 * The movement works with tiny numbers, and leva shows 2 decimals at most: the panel shows them in a unit of their
 * own (speed ×10⁻⁴ is 10 for 0.001).
 */
const RANGES_3D: Record<NumberOption, NumberRange> = {
  bounceForce: { exponent: -3, range: [0, 100, 1] },
  bounceThreshold: { exponent: 0, range: [-1.5, 1, 0.01] },
  centeringForce: { exponent: -4, range: [0, 100, 1] },
  directionChangeThreshold: { exponent: 0, range: [0, 1, 0.01] },
  directionSmoothingFactor: { exponent: 0, range: [0, 1, 0.01] },
  edgeDistanceThreshold: { exponent: 0, range: [0, 0.5, 0.01] },
  edgeRepulsionForce: { exponent: -3, range: [0, 200, 1] },
  noiseScale: { exponent: -4, range: [0, 500, 5] },
  speed: { exponent: -4, range: [0, 100, 1] },
};

const RANGES_2D: Record<NumberOption, NumberRange> = {
  bounceForce: { exponent: 0, range: [0, 5, 0.05] },
  bounceThreshold: { exponent: 0, range: [0, 1, 0.01] },
  centeringForce: { exponent: -7, range: [0, 1000, 1] },
  directionChangeThreshold: { exponent: 0, range: [0, 1, 0.01] },
  directionSmoothingFactor: { exponent: 0, range: [0, 1, 0.01] },
  edgeDistanceThreshold: { exponent: 0, range: [0, 0.3, 0.01] },
  edgeRepulsionForce: { exponent: -3, range: [0, 50, 1] },
  noiseScale: { exponent: -5, range: [0, 100, 1] },
  speed: { exponent: -5, range: [0, 200, 1] },
};

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const toSuperscript = (exponent: number) =>
  `⁻${String(-exponent).replace(/\d/g, (digit) => SUPERSCRIPTS[Number(digit)] ?? '')}`;

/** The keys of the movement inputs: prefixed, as the 3D and the 2D folders have the same options. */
export const movementKey = (prefix: string, option: keyof MovementOptions) => `${prefix}_${option}`;

/** A number of the panel, from its unit to the value of the movement (rounded: 20 × 10⁻⁵ is 0.0002, not 0.00020…1). */
const fromUnit = (display: number, exponent: number) => Number((display * 10 ** exponent).toPrecision(12));

function movementSchema(
  prefix: string,
  defaults: Readonly<MovementOptions>,
  ranges: Record<NumberOption, NumberRange>,
) {
  const numbers = Object.entries(ranges).map(([option, { exponent, range }]) => {
    const [min, max, step] = range;
    const label = exponent === 0 ? option : `${option} ×10${toSuperscript(exponent)}`;
    const value = fromUnit(defaults[option as NumberOption], -exponent);
    return [movementKey(prefix, option as NumberOption), { label, max, min, step, value }];
  });
  return {
    ...Object.fromEntries(numbers),
    [movementKey(prefix, 'clampToEdges')]: { label: 'clampToEdges', value: defaults.clampToEdges },
  } as Record<string, { label: string; value: boolean | number }>;
}

/** The movement options set in a folder of the panel, as the lamp takes them. */
export function readMovement(values: Record<string, unknown>, prefix: '2d' | '3d'): MovementOptions {
  const [key, ranges, defaults] =
    prefix === '3d'
      ? (['m3', RANGES_3D, DEFAULT_MOVEMENT_3D] as const)
      : (['m2', RANGES_2D, DEFAULT_MOVEMENT_2D] as const);
  const numbers = Object.entries(ranges).map(([option, { exponent }]) => [
    option,
    fromUnit(Number(values[movementKey(key, option as NumberOption)]), exponent),
  ]);
  return {
    ...defaults,
    ...(Object.fromEntries(numbers) as Record<NumberOption, number>),
    clampToEdges: values[movementKey(key, 'clampToEdges')] === true,
  };
}

export const MOVEMENT_3D_SCHEMA = movementSchema('m3', DEFAULT_MOVEMENT_3D, RANGES_3D);
export const MOVEMENT_2D_SCHEMA = movementSchema('m2', DEFAULT_MOVEMENT_2D, RANGES_2D);

/** The value of every input at the start, by its path in the panel: what Reset brings back. */
export const DEFAULT_VALUES: Record<string, unknown> = Object.fromEntries(
  Object.entries({
    '2D rendering': RENDERING_2D_SCHEMA,
    '3D rendering': RENDERING_3D_SCHEMA,
    Balls: BALLS_SCHEMA,
    'Movement 2D': MOVEMENT_2D_SCHEMA,
    'Movement 3D': MOVEMENT_3D_SCHEMA,
    Page: PAGE_SCHEMA,
  }).flatMap(([folder, schema]) =>
    Object.entries(schema as Record<string, unknown>).map(([key, input]) => [
      `${folder}.${key}`,
      typeof input === 'object' && input !== null && 'value' in input ? input.value : input,
    ]),
  ),
);
