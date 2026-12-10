import { describe, expect, it } from 'vitest';

import {
  DEFAULT_MOVEMENT_2D,
  DEFAULT_MOVEMENT_3D,
  DEFAULT_RENDER_2D,
  DEFAULT_RENDER_3D,
  resolveToggle,
  withDefaults,
} from './defaults.js';

describe('withDefaults', () => {
  it('gives the defaults without overrides', () => {
    expect(withDefaults(undefined, DEFAULT_MOVEMENT_3D)).toStrictEqual(DEFAULT_MOVEMENT_3D);
  });

  it('applies the overrides, skips the undefined ones, and replaces edges as a whole', () => {
    const edges = { x: { max: 1, min: -1 }, y: { max: 1, min: -1 }, z: { max: 1, min: -1 } };
    const options = withDefaults({ edges, noiseScale: undefined, speed: 0.01 }, DEFAULT_MOVEMENT_2D);

    expect(options.speed).toBe(0.01);
    expect(options.noiseScale).toBe(DEFAULT_MOVEMENT_2D.noiseScale);
    expect(options.edges).toBe(edges);
  });

  it('never changes the defaults', () => {
    withDefaults({ speed: 1 }, DEFAULT_MOVEMENT_3D);

    expect(DEFAULT_MOVEMENT_3D.speed).toBe(0.001);
    expect(Object.isFrozen(DEFAULT_MOVEMENT_3D)).toBe(true);
  });

  it('freezes the render defaults, nested options included', () => {
    for (const defaults of [
      DEFAULT_RENDER_2D,
      DEFAULT_RENDER_3D,
      ...Object.values(DEFAULT_RENDER_3D).filter((value) => typeof value === 'object'),
    ]) {
      expect(Object.isFrozen(defaults)).toBe(true);
    }
  });
});

describe('resolveToggle', () => {
  const defaults: Readonly<{ color: string; opacity: number }> = Object.freeze({ color: 'black', opacity: 0.25 });

  it('is null when the feature is off', () => {
    expect(resolveToggle(false, defaults)).toBeNull();
  });

  it('gives the defaults when the feature is on, or left out', () => {
    expect(resolveToggle(true, defaults)).toStrictEqual(defaults);
    expect(resolveToggle(undefined, defaults)).toStrictEqual(defaults);
  });

  it('fills the gaps of an object with the defaults, undefined options included', () => {
    expect(resolveToggle({ opacity: 0.5 }, defaults)).toStrictEqual({ color: 'black', opacity: 0.5 });
    expect(resolveToggle({ color: 'red', opacity: undefined }, defaults)).toStrictEqual({
      color: 'red',
      opacity: 0.25,
    });
    expect(resolveToggle({}, defaults)).toStrictEqual(defaults);
    expect(defaults).toStrictEqual({ color: 'black', opacity: 0.25 });
  });
});
