import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubReducedMotion } from '../../../test/matchMedia.js';
import { LavaLamp2D } from './index.js';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
});

afterEach(() => {
  vi.useRealTimers();
});

/** The blobs of the lamp: the children of its goo layer. */
const getBlobs = (container: HTMLElement) =>
  [...(container.querySelector('[style*="filter"]')?.children ?? [])] as HTMLElement[];
const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe('LavaLamp2D', () => {
  it('draws a blob per ball, placed at its spawn point before the first frame', () => {
    const { container } = render(
      <LavaLamp2D balls={[{ color: 'red' }, { color: 'blue', size: 10, spawnMode: 'center' }]} />,
    );
    const blobs = getBlobs(container);

    expect(blobs).toHaveLength(2);
    expect(blobs[0]?.style.width).toBe('300px'); // the default size of the ball at index 0
    expect(blobs[0]?.style.top).not.toBe('');
    expect(blobs[1]?.style.width).toBe('10px');
    expect(parseFloat(blobs[1]?.style.left ?? '')).toBeCloseTo(50, 0);
  });

  it('paints a blob with the 2D color of its ball, or its color', () => {
    const { container } = render(<LavaLamp2D balls={[{ color: 'red', color2d: 'blue' }, { color: 'teal' }]} />);
    const [first, second] = getBlobs(container);

    expect(first?.style.background).toBe('blue');
    expect(second?.style.background).toBe('teal');
  });

  it('moves the blobs 100 steps a second, whatever the frame rate', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.3); // spawns at 30%, heading to the top left corner
    const { container } = render(<LavaLamp2D balls={[{ color: 'red' }]} />);
    const [blob] = getBlobs(container);
    expect(blob?.style.left).toBe('30%');

    advance(1000);

    // 100 steps of 0.0002 along the diagonal of the cube: 1.15% on each axis
    const moved = 30 - parseFloat(blob?.style.left ?? '');
    expect(moved).toBeGreaterThan(1.05);
    expect(moved).toBeLessThan(1.2);
  });

  it('adds and removes blobs with the balls, without restarting the others', () => {
    const { container, rerender } = render(
      <LavaLamp2D balls={[{ color: 'red' }, { color: 'blue' }, { color: 'teal' }]} />,
    );
    advance(100);
    const firstLeft = getBlobs(container)[0]?.style.left;

    rerender(<LavaLamp2D balls={[{ color: 'red' }]} />);
    expect(getBlobs(container)).toHaveLength(1);
    expect(getBlobs(container)[0]?.style.left).toBe(firstLeft);

    rerender(<LavaLamp2D balls={[{ color: 'red' }, { color: 'blue' }]} />);
    expect(getBlobs(container)).toHaveLength(2);
    expect(getBlobs(container)[1]?.style.left).not.toBe('');
  });

  it('gives each lamp a goo filter of its own, blurred by the blur prop', () => {
    const { container } = render(
      <>
        <LavaLamp2D blur={4} />
        <LavaLamp2D />
      </>,
    );
    const filters = [...container.querySelectorAll('filter')];

    expect(new Set(filters.map((filter) => filter.id)).size).toBe(2);
    const gooLayers = [...container.querySelectorAll<HTMLElement>('[style*="filter"]')];
    expect(gooLayers.map((layer) => layer.style.filter)).toStrictEqual(filters.map((filter) => `url("#${filter.id}")`));
    expect(filters[0]?.querySelector('feGaussianBlur')?.getAttribute('stdDeviation')).toBe('4');
    expect(document.head.querySelectorAll('style[data-href="react-lava-lamp-wobble"]')).toHaveLength(1);
  });

  it('stops its animation loop when it unmounts', () => {
    const { unmount } = render(<LavaLamp2D />);
    advance(100);
    expect(vi.getTimerCount()).toBe(1); // the next frame

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops its animation loop while the visitor asks for reduced motion, and starts it again after', () => {
    const reducedMotion = stubReducedMotion(false);
    const { container } = render(<LavaLamp2D />);
    expect(vi.getTimerCount()).toBe(1);

    act(() => {
      reducedMotion.set(true);
    });
    expect(getBlobs(container)).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);

    act(() => {
      reducedMotion.set(false);
    });
    expect(getBlobs(container)).toHaveLength(3);
    expect(getBlobs(container)[0]?.style.left).not.toBe(''); // placed at once, before the first frame
    expect(vi.getTimerCount()).toBe(1);
  });

  it('draws nothing when the visitor asks for reduced motion', () => {
    stubReducedMotion(true);
    const { container } = render(<LavaLamp2D />);

    expect(container.firstElementChild?.childElementCount).toBe(0);
  });
});
