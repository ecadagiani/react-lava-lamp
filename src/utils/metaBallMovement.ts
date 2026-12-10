import type { Vector3Like } from './vector3.js';

import { randomBetween, randomBoolean } from './random.js';
import { Vector3 } from './vector3.js';

/** The lowest and the highest value of an axis. */
export type AxisRange = {
  max: number;
  min: number;
};

/** The box the meta balls move in. */
export type SceneEdges = {
  x: AxisRange;
  y: AxisRange;
  z: AxisRange;
};

/**
 * How the meta balls move. With their defaults, the 3D scene moves them in a box of about 1.7 × 1.2 × 1.45 units around
 * the origin, the 2D lamp in the [0, 1] square of its container: the two have their own defaults
 * (`DEFAULT_MOVEMENT_3D`, `DEFAULT_MOVEMENT_2D`).
 */
export type MovementOptions = {
  /** Force to bounce the meta ball off the other ones. */
  bounceForce: number;
  /**
   * An offset added to the sizes of two balls: they push each other away when the distance between them is under the
   * sum of the two sizes and this offset. Negative by default in 3D (`-0.75`), where the size of a ball is its
   * strength; positive in 2D (`0.25`), where the blobs have no size in the maths.
   */
  bounceThreshold: number;
  /** The point the balls are pulled towards. */
  center: Vector3Like;
  /** Force to pull the meta ball towards the center. */
  centeringForce: number;
  /** Whether to keep the meta ball inside the edges. */
  clampToEdges: boolean;
  /** To avoid a drastic change of direction: minimum angle from which the change is smoothed, 0-1. */
  directionChangeThreshold: number;
  /** Factor to smooth the change of direction, 0-1. */
  directionSmoothingFactor: number;
  /** Distance to the edges from which they push the ball back. */
  edgeDistanceThreshold: number;
  /** Force to push the meta ball back from the edges. */
  edgeRepulsionForce: number;
  /** The box the balls move in. */
  edges: SceneEdges;
  /** Strength of the wavy drift added to each ball. */
  noiseScale: number;
  /** Distance a ball travels at each step (100 steps a second in 2D, one per frame in 3D). */
  speed: number;
};

/**
 * Where a new ball appears: at the center, anywhere inside the edges, or just outside of them, heading in.
 */
export type SpawnMode = 'center' | 'inside' | 'outside';

type BallEdges = {
  max: Vector3;
  min: Vector3;
};

type OtherBall = {
  position: Vector3;
  size: number;
};

/** Where a meta ball is and where it goes. */
export type MetaBallMovement = {
  direction: Vector3;
  position: Vector3;
};

/** The box the center of a ball stays in: the edges of the scene, minus the radius of the ball. */
export function getMetaBallEdges(metaBallSize: number, edges: SceneEdges): BallEdges {
  const radius = metaBallSize / 2;
  return {
    max: new Vector3(edges.x.max - radius, edges.y.max - radius, edges.z.max - radius),
    min: new Vector3(edges.x.min + radius, edges.y.min + radius, edges.z.min + radius),
  };
}

export function calculateCenteringVector(
  position: Vector3,
  direction: Vector3,
  options: Pick<MovementOptions, 'center' | 'centeringForce'>,
): Vector3 {
  const directionToCenter = Vector3.from(options.center).sub(position);
  const distanceToCenter = position.distanceTo(options.center);
  // strong when far, weak when close, weak when moving towards, strong when moving away. (angle=0 if aligned, 0.5 if perpendicular, 1 if opposite)
  const centeringForce = distanceToCenter * options.centeringForce * (direction.angleTo(directionToCenter) / Math.PI);
  return directionToCenter.normalize().multiplyScalar(centeringForce);
}

/** A random point between the two values of each axis. */
const randomPoint = (min: Vector3Like, max: Vector3Like) =>
  new Vector3(randomBetween(min.x, max.x), randomBetween(min.y, max.y), randomBetween(min.z, max.z));

/** A random direction, of the length of a step. */
const randomDirection = (speed: number) =>
  randomPoint(new Vector3(-1, -1, -1), new Vector3(1, 1, 1))
    .normalize()
    .multiplyScalar(speed);

/** A value on one axis just outside the edges, on a random side: at most one ball size away. */
const randomOutside = (min: number, max: number, metaBallSize: number) =>
  randomBoolean() ? randomBetween(min - metaBallSize, min) : randomBetween(max, max + metaBallSize);

/** Where a new ball starts and where it heads, depending on its spawn mode ('inside' when undefined). */
export function getInitialMetaBallMovement(
  metaBallSize: number,
  spawnMode: SpawnMode | undefined,
  options: MovementOptions,
): MetaBallMovement {
  const edges = getMetaBallEdges(metaBallSize, options.edges);
  switch (spawnMode) {
    case 'center': {
      const { center } = options;
      return {
        direction: randomDirection(options.speed),
        position: randomPoint(
          new Vector3(center.x - 0.001, center.y - 0.001, center.z - 0.001),
          new Vector3(center.x + 0.001, center.y + 0.001, center.z + 0.001),
        ),
      };
    }
    case 'inside':
    case undefined:
      return { direction: randomDirection(options.speed), position: randomPoint(edges.min, edges.max) };
    case 'outside': {
      const position = new Vector3(
        randomOutside(edges.min.x, edges.max.x, metaBallSize),
        randomOutside(edges.min.y, edges.max.y, metaBallSize),
        randomOutside(edges.min.z, edges.max.z, metaBallSize),
      );
      const direction = calculateCenteringVector(position, new Vector3(0, 0, 0), options);
      return { direction: direction.normalize().multiplyScalar(options.speed), position };
    }
  }
}

export function calculateEdgeRepulsionVector(
  position: Vector3,
  edges: BallEdges,
  options: Pick<MovementOptions, 'edgeDistanceThreshold' | 'edgeRepulsionForce'>,
): Vector3 {
  const calculateAxisRepulsion = (distToMin: number, distToMax: number) => {
    let repulsion = 0;
    if (distToMin < options.edgeDistanceThreshold) {
      repulsion += options.edgeRepulsionForce * (1 - distToMin / options.edgeDistanceThreshold);
    }
    if (distToMax < options.edgeDistanceThreshold) {
      repulsion -= options.edgeRepulsionForce * (1 - distToMax / options.edgeDistanceThreshold);
    }
    return repulsion;
  };

  // Calculate distances to each boundary
  const distMin = position.clone().sub(edges.min);
  const distMax = edges.max.clone().sub(position);

  // Apply repulsion force for each axis
  return new Vector3(
    calculateAxisRepulsion(distMin.x, distMax.x),
    calculateAxisRepulsion(distMin.y, distMax.y),
    calculateAxisRepulsion(distMin.z, distMax.z),
  );
}

/** A slow wave that drifts each ball its own way: the index shifts its phase. */
export function calculateNoiseVector(
  time: number,
  index: number,
  options: Pick<MovementOptions, 'noiseScale'>,
): Vector3 {
  return new Vector3(
    Math.sin(time * 0.5 + index) * 0.8,
    Math.cos(time * 0.3 + index * 2),
    Math.sin(time * 0.4 + index * 3) * 0.8,
  ).multiplyScalar(options.noiseScale);
}

/** Calculates the repulsion vector between the current meta ball and the other meta balls of the scene. */
export function calculateOtherBallsRepulsionVector(
  position: Vector3,
  size: number,
  otherBalls: OtherBall[],
  options: Pick<MovementOptions, 'bounceForce' | 'bounceThreshold'>,
): Vector3 {
  const repulsion = new Vector3();

  otherBalls.forEach((ball) => {
    const distance = position.distanceTo(ball.position);
    if (distance <= options.bounceThreshold + size + ball.size) {
      // Repulsion force is stronger when closer, and when the balls are bigger, but weaker when we have many balls
      const repulsionForce = (((size + ball.size) / distance) * options.bounceForce) / otherBalls.length;
      const reverseDirectionToBall = position.clone().sub(ball.position).normalize();
      repulsion.add(reverseDirectionToBall.multiplyScalar(repulsionForce));
    }
  });
  return repulsion;
}

/**
 * Calculates the movement of a meta ball for one step.
 * @param ball.index - The index of the meta ball, which shifts its noise.
 * @param ball.time - The time factor of the noise, in seconds.
 * @returns The new position and direction of the meta ball.
 */
export function calculateMetaBallMovement(
  ball: { direction: Vector3; index: number; otherBalls: OtherBall[]; position: Vector3; size: number; time: number },
  options: MovementOptions,
): MetaBallMovement {
  const { direction, index, otherBalls, position, size, time } = ball;
  const edges = getMetaBallEdges(size, options.edges);
  const newPosition = position.clone();
  const newDirection = direction.clone();

  const noiseVector = calculateNoiseVector(time, index, options);
  const centeringVector = calculateCenteringVector(position, direction, options);
  const otherBallsRepulsion = calculateOtherBallsRepulsionVector(position, size, otherBalls, options);
  const edgeForce = calculateEdgeRepulsionVector(newPosition, edges, options);

  newDirection.add(noiseVector);
  newDirection.add(centeringVector);
  newDirection.add(otherBallsRepulsion);
  newDirection.add(edgeForce);

  // Calculate angle from previous direction (angle=0 if aligned, 0.5 if perpendicular, 1 if opposite)
  const angleFromPrevious = newDirection.angleTo(direction) / Math.PI;

  // If the change in direction is too drastic, smooth it out
  if (angleFromPrevious > options.directionChangeThreshold) {
    newDirection.normalize().lerp(direction, options.directionSmoothingFactor);
  }
  // normalize the direction (to put to 1 length), and multiply by the speed. To have a constant speed
  newDirection.normalize().multiplyScalar(options.speed);

  // move the ball througt the direction vector
  newPosition.add(newDirection);

  // security check for the EDGES
  if (options.clampToEdges) newPosition.clamp(edges.min, edges.max);

  return {
    direction: newDirection,
    position: newPosition,
  };
}
