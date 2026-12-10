import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { isMobileUserAgent } from '../utils/device.js';
import { useDeviceOrientation } from './useDeviceOrientation.js';

vi.mock('../utils/device.js', () => ({ isMobileUserAgent: vi.fn() }));

/** The answer of iOS to the permission request, settled by the test. */
function deferPermission() {
  let resolve: (state: PermissionState) => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const promise = new Promise<PermissionState>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, reject, resolve };
}

/** Safari on iOS: the class of the event (the hook reads only this method of it) asks the visitor for the permission. */
function stubIOS(requestPermission: () => Promise<PermissionState>) {
  vi.stubGlobal('DeviceOrientationEvent', { requestPermission });
}

const tilt = (beta: number, gamma: number) => {
  window.dispatchEvent(Object.assign(new Event('deviceorientation'), { alpha: 0, beta, gamma }));
};

/** The deviceorientation listeners the hook added and has not removed. */
function trackListeners() {
  const listeners = new Set<unknown>();
  const add = window.addEventListener.bind(window);
  const remove = window.removeEventListener.bind(window);
  vi.spyOn(window, 'addEventListener').mockImplementation((type, listener) => {
    if (type === 'deviceorientation') listeners.add(listener);
    add(type, listener);
  });
  vi.spyOn(window, 'removeEventListener').mockImplementation((type, listener) => {
    if (type === 'deviceorientation') listeners.delete(listener);
    remove(type, listener);
  });
  return listeners;
}

beforeEach(() => {
  vi.mocked(isMobileUserAgent).mockReturnValue(true);
});

describe('useDeviceOrientation', () => {
  it('listens to nothing on a desktop', () => {
    vi.mocked(isMobileUserAgent).mockReturnValue(false);
    const listeners = trackListeners();
    const { result } = renderHook(() => useDeviceOrientation());

    expect(result.current.isPhone).toBe(false);
    expect(listeners.size).toBe(0);
  });

  it('reads the tilt of a phone that needs no permission, and stops on unmount', () => {
    const listeners = trackListeners();
    const { result, unmount } = renderHook(() => useDeviceOrientation());

    tilt(20, -10);
    expect(result.current.orientationRef.current).toStrictEqual({ alpha: 0, beta: 20, gamma: -10 });

    unmount();
    expect(listeners.size).toBe(0);
  });

  it('on iOS, listens once the visitor grants the permission', async () => {
    const permission = deferPermission();
    const requestPermission = vi.fn(() => permission.promise);
    stubIOS(requestPermission);
    const listeners = trackListeners();
    const { result, unmount } = renderHook(() => useDeviceOrientation());

    expect(requestPermission).toHaveBeenCalledOnce();
    expect(listeners.size).toBe(0);

    await act(async () => {
      permission.resolve('granted');
      await permission.promise;
    });
    expect(listeners.size).toBe(1);
    tilt(45, 30);
    expect(result.current.orientationRef.current.beta).toBe(45);

    unmount();
    expect(listeners.size).toBe(0);
  });

  type Permission = ReturnType<typeof deferPermission>;
  it.each([
    [
      'denies',
      (permission: Permission) => {
        permission.resolve('denied');
      },
    ],
    [
      'refuses outside of a tap',
      (permission: Permission) => {
        permission.reject(new Error('NotAllowedError'));
      },
    ],
  ])('on iOS, keeps the camera still when the browser %s', async (_, settle) => {
    const permission = deferPermission();
    stubIOS(() => permission.promise);
    const listeners = trackListeners();
    const { result } = renderHook(() => useDeviceOrientation());

    await act(async () => {
      settle(permission);
      await permission.promise.catch(() => undefined);
    });
    tilt(45, 30);

    expect(listeners.size).toBe(0);
    expect(result.current.orientationRef.current.beta).toBe(0);
  });

  it('on iOS, adds no listener when the permission comes after the unmount', async () => {
    const permission = deferPermission();
    stubIOS(() => permission.promise);
    const listeners = trackListeners();
    const { unmount } = renderHook(() => useDeviceOrientation());

    unmount();
    await act(async () => {
      permission.resolve('granted');
      await permission.promise;
    });

    expect(listeners.size).toBe(0);
  });
});
