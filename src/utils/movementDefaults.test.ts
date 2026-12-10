import { describe, expect, it } from 'vitest';

import { DEFAULT_MOVEMENT_2D, DEFAULT_MOVEMENT_3D, withMovementDefaults } from './movementDefaults.js';

describe('withMovementDefaults', () => {
  it('gives the defaults without overrides', () => {
    expect(withMovementDefaults(undefined, DEFAULT_MOVEMENT_3D)).toStrictEqual(DEFAULT_MOVEMENT_3D);
  });

  it('applies the overrides, skips the undefined ones, and replaces edges as a whole', () => {
    const edges = { x: { max: 1, min: -1 }, y: { max: 1, min: -1 }, z: { max: 1, min: -1 } };
    const options = withMovementDefaults({ edges, noiseScale: undefined, speed: 0.01 }, DEFAULT_MOVEMENT_2D);

    expect(options.speed).toBe(0.01);
    expect(options.noiseScale).toBe(DEFAULT_MOVEMENT_2D.noiseScale);
    expect(options.edges).toBe(edges);
  });

  it('never changes the defaults', () => {
    withMovementDefaults({ speed: 1 }, DEFAULT_MOVEMENT_3D);

    expect(DEFAULT_MOVEMENT_3D.speed).toBe(0.001);
    expect(Object.isFrozen(DEFAULT_MOVEMENT_3D)).toBe(true);
  });
});
