import { useEffect, useRef } from 'react';

import { isMobileUserAgent } from '../utils/device.js';

/** iOS 13+ asks the visitor before it gives the orientation of the device. */
type DeviceOrientationEventIOS = {
  requestPermission?: () => Promise<PermissionState>;
};

type DeviceOrientation = { alpha: number; beta: number; gamma: number };

/**
 * The orientation of the phone, in degrees, read by the frame loop: a ref, so the 60 events a second do not render.
 * On other devices it stays at 0.
 */
export function useDeviceOrientation() {
  const orientationRef = useRef<DeviceOrientation>({ alpha: 0, beta: 0, gamma: 0 });
  const isPhone = isMobileUserAgent();

  useEffect(
    function listenToTheOrientation() {
      if (!isPhone) return undefined;
      // the permission may come after the unmount: the listener is then never added
      let cancelled = false;

      const handleOrientation = (event: DeviceOrientationEvent) => {
        orientationRef.current = {
          alpha: event.alpha ?? 0, // Z axis (0 to 360)
          beta: event.beta ?? 0, // X axis (-180 to 180)
          gamma: event.gamma ?? 0, // Y axis (-90 to 90)
        };
      };

      const OrientationEvent =
        typeof DeviceOrientationEvent !== 'undefined'
          ? // Safari on iOS adds requestPermission to the class
            (DeviceOrientationEvent as DeviceOrientationEventIOS)
          : undefined;
      if (typeof OrientationEvent?.requestPermission === 'function') {
        // iOS 13+ requires user permission
        OrientationEvent.requestPermission()
          .then((permissionState) => {
            if (permissionState === 'granted' && !cancelled) {
              window.addEventListener('deviceorientation', handleOrientation);
            }
          })
          .catch(() => {
            // iOS refuses outside of a tap until the page has the permission: the camera then stays still
          });
      } else {
        // Non iOS 13+ devices
        window.addEventListener('deviceorientation', handleOrientation);
      }

      return function stopListening() {
        cancelled = true;
        window.removeEventListener('deviceorientation', handleOrientation);
      };
    },
    [isPhone],
  );

  return { isPhone, orientationRef };
}
