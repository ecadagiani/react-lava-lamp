import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';

import { useDeviceOrientation } from '../../hooks/useDeviceOrientation.js';

type CameraControllerProps = {
  gyroscopeSensitivity: number;
  pointerSensitivity: number;
};

const INITIAL_POSITION = { x: 0, y: 0 };

/** Moves the camera a little with the pointer (desktop) or the tilt of the phone, for a parallax effect. */
function CameraController({ gyroscopeSensitivity, pointerSensitivity }: CameraControllerProps) {
  const { isPhone, orientationRef } = useDeviceOrientation();
  const camera = useThree((state) => state.camera);

  useEffect(
    function centerTheCameraWhenTurnedOff() {
      return function centerTheCamera() {
        camera.position.x = INITIAL_POSITION.x;
        camera.position.y = INITIAL_POSITION.y;
        camera.lookAt(0, 0, 0);
      };
    },
    [camera],
  );

  // the position of the mouse on the page, not three's pointer: the canvas is a background, which events go through
  const mousePositionRef = useRef({ x: 0, y: 0 });
  useEffect(function followTheMouse() {
    const onMouseMove = (event: MouseEvent) => {
      mousePositionRef.current = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: -(event.clientY / window.innerHeight) * 2 + 1,
      };
    };
    document.addEventListener('mousemove', onMouseMove);
    return function stopFollowingTheMouse() {
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  useFrame(({ camera }) => {
    // Camera movement on mouse or giroscope
    if (isPhone) {
      // Use gyroscope data for phone
      const { beta, gamma } = orientationRef.current;
      camera.position.x = INITIAL_POSITION.x + (gamma / 90) * gyroscopeSensitivity;
      camera.position.y = INITIAL_POSITION.y + (beta / 180) * gyroscopeSensitivity;
    } else {
      // Use mouse position for non-phone devices
      camera.position.x = INITIAL_POSITION.x + mousePositionRef.current.x * pointerSensitivity;
      camera.position.y = INITIAL_POSITION.y + mousePositionRef.current.y * pointerSensitivity;
    }
    camera.lookAt(0, 0, 0);
  });

  return null;
}

export default CameraController;
