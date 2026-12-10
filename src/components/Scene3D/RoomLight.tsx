import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * A neutral studio light (three's RoomEnvironment), rendered once on the GPU: the balls keep their colors and get
 * soft reflections without an HDR image to download. The lights alone leave them dark.
 */
function RoomLight() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(
    function lightTheScene() {
      const pmremGenerator = new PMREMGenerator(gl);
      const room = new RoomEnvironment();
      const environment = pmremGenerator.fromScene(room, 0.04).texture;
      room.dispose();
      pmremGenerator.dispose();
      // eslint-disable-next-line react-hooks/immutability -- three.js objects are mutable: R3F hands out the scene to change it
      scene.environment = environment;

      return function removeTheLight() {
        // an HDR image already loaded may have taken its place in the same commit: it stays
        if (scene.environment === environment) scene.environment = null;
        environment.dispose();
      };
    },
    [gl, scene],
  );

  return null;
}

export default RoomLight;
