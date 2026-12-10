/**
 * A random number between min and max: the floating form of lodash's `random`, which the lava lamp first used.
 * @param min - the lowest value
 * @param max - the highest value
 * @returns a number in [min, max)
 */
export function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Heads or tails, like lodash's `random(0, 1)` read as a boolean. */
export function randomBoolean(): boolean {
  return Math.random() < 0.5;
}
