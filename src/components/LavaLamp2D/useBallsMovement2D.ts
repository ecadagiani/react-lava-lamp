import type { RefObject } from 'react';

import { useEffect, useLayoutEffect, useRef } from 'react';

import type { LavaLampBall } from '../../types.js';
import type { MetaBallMovement, MovementOptions } from '../../utils/metaBallMovement.js';

import { calculateMetaBallMovement, getInitialMetaBallMovement } from '../../utils/metaBallMovement.js';

/** The maths of the movement is tuned for a step every 10 ms: the loop keeps that pace, whatever the frame rate. */
export const STEP_MS = 10;
/** After a pause (a hidden tab), the loop catches up one second at most instead of freezing to replay it all. */
const MAX_STEPS_PER_FRAME = 100;

/** A blob in motion, and the time it appeared at on the clock of the loop, in ms: its noise starts there. */
type BallState = MetaBallMovement & { spawnedAt: number };

type Simulation = {
  balls: readonly LavaLampBall[];
  /** The time of the loop, in ms: STEP_MS more at each step. */
  clock: number;
  options: MovementOptions;
  states: BallState[];
};

/** Gives a state to each new ball, by its spawn mode, and drops the states of the removed ones. */
function syncStates(simulation: Simulation) {
  const { balls, clock, options, states } = simulation;
  states.length = Math.min(states.length, balls.length);
  for (let index = states.length; index < balls.length; index++) {
    // a blob has no size in the [0, 1] space it moves in: its size is in pixels
    states.push({ ...getInitialMetaBallMovement(0, balls[index]?.spawnMode, options), spawnedAt: clock });
  }
}

/** Moves every ball one step. Each one sees the new position of the balls moved before it, as the lamp always did. */
function step(simulation: Simulation) {
  const { options, states } = simulation;
  simulation.clock += STEP_MS;
  states.forEach((state, index) => {
    const otherBalls = states.flatMap((other, i) => (i === index ? [] : [{ position: other.position, size: 0 }]));
    const { direction, position } = calculateMetaBallMovement(
      {
        direction: state.direction,
        index,
        otherBalls,
        position: state.position,
        size: 0,
        time: (simulation.clock - state.spawnedAt) / 1000,
      },
      options,
    );
    states[index] = { direction, position, spawnedAt: state.spawnedAt };
  });
}

/** Writes the positions on the blobs, as a fraction of the container: no render for each frame. */
function draw(states: BallState[], blobs: (HTMLElement | null)[]) {
  states.forEach((state, index) => {
    const blob = blobs[index];
    if (!blob) return;
    blob.style.left = `${state.position.x * 100}%`;
    blob.style.top = `${state.position.y * 100}%`;
  });
}

/**
 * Moves the blobs of the 2D lamp with one requestAnimationFrame loop for all of them, a step every 10 ms.
 * The loop reads the latest balls and options at each frame: changing them does not restart it.
 * @param blobsRef - the elements of the blobs, by index
 * @param enabled - false to stop the loop
 */
export function useBallsMovement2D(
  balls: readonly LavaLampBall[],
  options: MovementOptions,
  blobsRef: RefObject<(HTMLElement | null)[]>,
  enabled: boolean,
): void {
  const simulationRef = useRef<Simulation>({ balls, clock: 0, options, states: [] });

  // before the paint: a new blob appears at its spawn point, never at the corner of the container
  useLayoutEffect(function placeTheNewBlobs() {
    const simulation = simulationRef.current;
    simulation.balls = balls;
    simulation.options = options;
    if (!enabled) return;
    syncStates(simulation);
    draw(simulation.states, blobsRef.current);
  });

  useEffect(
    function runTheLoop() {
      if (!enabled) return undefined;
      const simulation = simulationRef.current;
      let frame = 0;
      let previousTime: number | undefined;
      let pendingTime = 0;

      const onFrame = (time: number) => {
        pendingTime += time - (previousTime ?? time);
        previousTime = time;
        const steps = Math.min(Math.floor(pendingTime / STEP_MS), MAX_STEPS_PER_FRAME);
        pendingTime = steps === MAX_STEPS_PER_FRAME ? 0 : pendingTime - steps * STEP_MS;
        for (let i = 0; i < steps; i++) step(simulation);
        draw(simulation.states, blobsRef.current);
        frame = requestAnimationFrame(onFrame);
      };
      frame = requestAnimationFrame(onFrame);

      return function stopTheLoop() {
        cancelAnimationFrame(frame);
      };
    },
    [enabled, blobsRef],
  );
}
