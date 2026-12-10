import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { LavaLampProps } from '../../types.js';

import { stubReducedMotion } from '../../../test/matchMedia.js';

/** Counts the loads of the 3D module, which each test replaces. */
const loadScene3D = vi.fn<() => void>();
const probeWebGL = vi.fn<() => boolean>();

type FakeScene3D = (props: Partial<LavaLampProps>) => null;

/**
 * The lamp, fresh for each test: React.lazy keeps the module it loaded once.
 * @param options.webGL - what the WebGL probe answers
 * @param options.scene3D - the 3D module: a component, or the error its import fails with
 */
async function renderLavaLamp({
  props = {},
  scene3D = () => null,
  webGL,
}: {
  props?: LavaLampProps;
  scene3D?: Error | FakeScene3D;
  webGL: boolean;
}) {
  vi.resetModules();
  probeWebGL.mockReturnValue(webGL);
  vi.doMock('../../utils/webgl.js', () => ({ canUseWebGL: probeWebGL }));
  vi.doMock('../Scene3D/index.js', () => {
    loadScene3D();
    if (scene3D instanceof Error) throw scene3D;
    return { default: scene3D };
  });
  const { LavaLamp } = await import('./index.js');
  return { ...render(<LavaLamp {...props} />), LavaLamp };
}

/** The 2D lamp draws its blobs through an SVG filter of its own. */
const has2DLamp = (container: HTMLElement) => container.querySelector('filter[id^="react-lava-lamp-goo"]') !== null;

beforeEach(() => {
  loadScene3D.mockClear();
  probeWebGL.mockClear();
});

describe('LavaLamp', () => {
  it('draws the 2D lamp without loading the 3D module when the browser has no WebGL', async () => {
    const { container } = await renderLavaLamp({ webGL: false });

    expect(has2DLamp(container)).toBe(true);
    expect(loadScene3D).not.toHaveBeenCalled();
  });

  it('loads the 3D scene and gives it the 3D props when the browser has WebGL', async () => {
    const scene3D = vi.fn<FakeScene3D>(() => null);
    const balls = [{ color: 'red' }];
    const movement3d = { speed: 0.002 };
    await renderLavaLamp({
      props: { balls, blur: 4, fogColor: 'blue', movement2d: { speed: 1 }, movement3d, resolution: 40 },
      scene3D,
      webGL: true,
    });

    await vi.waitFor(() => {
      expect(scene3D).toHaveBeenCalled();
    });
    expect(scene3D.mock.lastCall?.[0]).toStrictEqual({ balls, fogColor: 'blue', movement3d, resolution: 40 });
  });

  it('draws the 2D lamp when the 3D module fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined); // React logs the error it hands to the boundary
    const { container } = await renderLavaLamp({ scene3D: new Error('network error'), webGL: true });

    await vi.waitFor(() => {
      expect(has2DLamp(container)).toBe(true);
    });
    expect(loadScene3D).toHaveBeenCalledOnce();
  });

  it('draws the 2D lamp when the 3D scene throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const scene3D = () => {
      throw new Error('WebGL context lost');
    };
    const { container } = await renderLavaLamp({ scene3D, webGL: true });

    await vi.waitFor(() => {
      expect(has2DLamp(container)).toBe(true);
    });
  });

  it('tries the 3D scene again when the mode changes after it threw', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let broken = true;
    const scene3D = vi.fn<FakeScene3D>(() => {
      if (broken) throw new Error('WebGL context lost');
      return null;
    });
    const { container, LavaLamp, rerender } = await renderLavaLamp({ scene3D, webGL: true });
    await vi.waitFor(() => {
      expect(has2DLamp(container)).toBe(true);
    });
    broken = false;
    const calls = scene3D.mock.calls.length;

    // the same mode keeps the 2D lamp: the boundary does not retry by itself
    rerender(<LavaLamp mode="auto" />);
    expect(has2DLamp(container)).toBe(true);
    expect(scene3D).toHaveBeenCalledTimes(calls);

    rerender(<LavaLamp mode="3d" />);
    expect(has2DLamp(container)).toBe(false);
    expect(scene3D.mock.calls.length).toBeGreaterThan(calls);
  });

  it('draws in 2D with mode "2d", even with WebGL', async () => {
    const { container } = await renderLavaLamp({ props: { mode: '2d' }, webGL: true });

    expect(has2DLamp(container)).toBe(true);
    expect(loadScene3D).not.toHaveBeenCalled();
  });

  it('loads the 3D scene with mode "3d" without probing WebGL', async () => {
    const scene3D = vi.fn<FakeScene3D>(() => null);
    const { container } = await renderLavaLamp({ props: { mode: '3d' }, scene3D, webGL: false });

    await vi.waitFor(() => {
      expect(scene3D).toHaveBeenCalled();
    });
    expect(probeWebGL).not.toHaveBeenCalled();
    expect(has2DLamp(container)).toBe(false);
  });

  it('draws nothing, and loads nothing, when the visitor asks for reduced motion', async () => {
    stubReducedMotion(true);
    const { container } = await renderLavaLamp({ webGL: true });

    expect(container.firstElementChild?.childElementCount).toBe(0);
    expect(loadScene3D).not.toHaveBeenCalled();
  });

  it('follows the reduced motion setting live, and stops listening on unmount', async () => {
    const reducedMotion = stubReducedMotion(true);
    const { container, unmount } = await renderLavaLamp({ webGL: false });
    expect(has2DLamp(container)).toBe(false);

    act(() => {
      reducedMotion.set(false);
    });
    expect(has2DLamp(container)).toBe(true);

    act(() => {
      reducedMotion.set(true);
    });
    expect(container.firstElementChild?.childElementCount).toBe(0);

    unmount();
    expect(reducedMotion.listenerCount).toBe(0);
  });

  it('fills its positioned parent, with the class and the style it gets', async () => {
    const { container } = await renderLavaLamp({ props: { className: 'lamp', style: { zIndex: -1 } }, webGL: false });
    const lamp = container.firstElementChild as HTMLElement;

    expect(lamp.className).toBe('lamp');
    expect(lamp.style.position).toBe('absolute');
    expect(lamp.style.inset).toBe('0px');
    expect(lamp.style.zIndex).toBe('-1');
    expect(lamp.style.background).toBe('');
  });
});
