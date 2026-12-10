import { describe, expect, it } from 'vitest';

import {
  calculateCenteringVector,
  calculateEdgeRepulsionVector,
  calculateMetaBallMovement,
  calculateNoiseVector,
  calculateOtherBallsRepulsionVector,
  getInitialMetaBallMovement,
  getMetaBallEdges,
} from './metaBallMovement.js';
import { DEFAULT_MOVEMENT_2D, DEFAULT_MOVEMENT_3D } from './movementDefaults.js';
import { Vector3 } from './vector3.js';

const toArray = (vector: { x: number; y: number; z: number }) => [vector.x, vector.y, vector.z];
const SPAWNS_TO_TRY = 50;

describe('getMetaBallEdges', () => {
  it('keeps the whole ball inside the edges: they shrink by its radius', () => {
    const edges = getMetaBallEdges(0.4, DEFAULT_MOVEMENT_3D.edges);

    const expected = { max: [0.65, 0.4, 0.4], min: [-0.65, -0.4, -0.65] };

    for (const bound of ['min', 'max'] as const) {
      toArray(edges[bound]).forEach((value, axis) => {
        expect(value).toBeCloseTo(expected[bound][axis] ?? Number.NaN);
      });
    }
  });
});

describe('calculateCenteringVector', () => {
  const options = { center: { x: 0, y: 0, z: 0 }, centeringForce: 0.1 };

  it('pulls towards the center, harder when the ball moves away from it', () => {
    const position = new Vector3(2, 0, 0);
    const away = calculateCenteringVector(position, new Vector3(1, 0, 0), options);
    const towards = calculateCenteringVector(position, new Vector3(-1, 0, 0), options);

    expect(away.x).toBeCloseTo(-0.2); // distance 2 × force 0.1 × angle 1
    expect(towards.length()).toBe(0);
  });

  it('does not pull a ball at the center', () => {
    expect(calculateCenteringVector(new Vector3(), new Vector3(1, 0, 0), options).length()).toBe(0);
  });
});

describe('calculateEdgeRepulsionVector', () => {
  const edges = { max: new Vector3(1, 1, 1), min: new Vector3(0, 0, 0) };
  const options = { edgeDistanceThreshold: 0.1, edgeRepulsionForce: 1 };

  it('pushes back from an edge, harder when closer', () => {
    expect(calculateEdgeRepulsionVector(new Vector3(0.05, 0.5, 0.95), edges, options).x).toBeCloseTo(0.5);
    expect(calculateEdgeRepulsionVector(new Vector3(0.05, 0.5, 0.95), edges, options).z).toBeCloseTo(-0.5);
    expect(calculateEdgeRepulsionVector(new Vector3(0, 0.5, 0.5), edges, options).x).toBeCloseTo(1);
  });

  it('leaves a ball far from the edges alone', () => {
    expect(toArray(calculateEdgeRepulsionVector(new Vector3(0.5, 0.5, 0.5), edges, options))).toStrictEqual([0, 0, 0]);
  });
});

describe('calculateNoiseVector', () => {
  it('is a wave scaled by noiseScale, shifted by the index', () => {
    expect(calculateNoiseVector(0, 0, { noiseScale: 0 }).length()).toBe(0);
    expect(toArray(calculateNoiseVector(0, 0, { noiseScale: 2 }))).toStrictEqual([0, 2, 0]);
    expect(calculateNoiseVector(1, 1, { noiseScale: 1 })).not.toStrictEqual(
      calculateNoiseVector(1, 2, { noiseScale: 1 }),
    );
  });
});

describe('calculateOtherBallsRepulsionVector', () => {
  const options = { bounceForce: 1, bounceThreshold: 0.5 };

  it('pushes away from a ball within the threshold', () => {
    const other = { position: new Vector3(0.25, 0, 0), size: 0 };
    const repulsion = calculateOtherBallsRepulsionVector(new Vector3(), 0.5, [other], options);

    expect(repulsion.x).toBeCloseTo(-2); // (0.5 / 0.25) × 1 / 1 ball
    expect(repulsion.y).toBe(0);
  });

  it('ignores the balls beyond the threshold', () => {
    const other = { position: new Vector3(5, 0, 0), size: 0 };

    expect(calculateOtherBallsRepulsionVector(new Vector3(), 0.5, [other], options).length()).toBe(0);
  });
});

describe('calculateMetaBallMovement', () => {
  const ball = {
    direction: new Vector3(1, 0, 0),
    index: 0,
    otherBalls: [],
    position: new Vector3(),
    size: 0.4,
    time: 0,
  };

  it('moves the ball by exactly its speed', () => {
    const { direction, position } = calculateMetaBallMovement(ball, DEFAULT_MOVEMENT_3D);

    expect(direction.length()).toBeCloseTo(DEFAULT_MOVEMENT_3D.speed);
    expect(position.distanceTo(ball.position)).toBeCloseTo(DEFAULT_MOVEMENT_3D.speed);
  });

  it('does not change its inputs', () => {
    calculateMetaBallMovement(ball, DEFAULT_MOVEMENT_3D);

    expect(toArray(ball.position)).toStrictEqual([0, 0, 0]);
    expect(toArray(ball.direction)).toStrictEqual([1, 0, 0]);
  });

  it('keeps the ball inside the edges with clampToEdges', () => {
    const outside = { ...ball, position: new Vector3(5, 5, 5) };
    const clamped = calculateMetaBallMovement(outside, { ...DEFAULT_MOVEMENT_3D, clampToEdges: true });
    const free = calculateMetaBallMovement(outside, DEFAULT_MOVEMENT_3D);

    expect(clamped.position.x).toBeCloseTo(0.65);
    expect(free.position.x).toBeGreaterThan(4);
  });

  it('smooths a drastic change of direction', () => {
    // heading right and a little up into the right wall, which pushes it back left
    const towardsAWall = { ...ball, direction: new Vector3(0.001, 0.0005, 0), position: new Vector3(0.65, 0, 0) };
    const options = { ...DEFAULT_MOVEMENT_3D, edgeRepulsionForce: 10 };
    const { direction } = calculateMetaBallMovement(towardsAWall, options);
    const unsmoothed = calculateMetaBallMovement(towardsAWall, { ...options, directionChangeThreshold: 1 });

    expect(direction.x).toBeLessThan(0);
    expect(direction.y).toBeGreaterThan(unsmoothed.direction.y); // it keeps more of its previous heading
  });
});

describe('getInitialMetaBallMovement', () => {
  const spawn = (...args: Parameters<typeof getInitialMetaBallMovement>) =>
    Array.from({ length: SPAWNS_TO_TRY }, () => getInitialMetaBallMovement(...args));

  it.each([
    ['3D', 0.4, DEFAULT_MOVEMENT_3D],
    ['2D', 0, DEFAULT_MOVEMENT_2D],
  ] as const)('in %s, starts every ball at the speed of the movement', (_, size, options) => {
    for (const mode of ['center', 'inside', 'outside'] as const) {
      for (const { direction } of spawn(size, mode, options)) {
        expect(direction.length()).toBeCloseTo(options.speed);
      }
    }
  });

  it('starts a "center" ball at the center', () => {
    for (const { position } of spawn(0.4, 'center', DEFAULT_MOVEMENT_3D)) {
      expect(position.length()).toBeLessThan(0.002);
    }
  });

  it('starts an "inside" ball (the default) anywhere inside the edges, not only on a corner', () => {
    const edges = getMetaBallEdges(0, DEFAULT_MOVEMENT_2D.edges);
    const positions = spawn(0, undefined, DEFAULT_MOVEMENT_2D).map(({ position }) => position);

    for (const position of positions) {
      expect(toArray(position.clone().clamp(edges.min, edges.max))).toStrictEqual(toArray(position));
    }
    expect(positions.some(({ x }) => x > 0 && x < 1)).toBe(true);
  });

  it('starts an "outside" ball beyond the edges, heading towards the center', () => {
    const edges = getMetaBallEdges(0.4, DEFAULT_MOVEMENT_3D.edges);

    for (const { direction, position } of spawn(0.4, 'outside', DEFAULT_MOVEMENT_3D)) {
      expect(position.x < edges.min.x || position.x > edges.max.x).toBe(true);
      expect(position.y < edges.min.y || position.y > edges.max.y).toBe(true);
      expect(direction.dot(new Vector3().sub(position))).toBeGreaterThan(0);
    }
  });
});
