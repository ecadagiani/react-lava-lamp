import type { ReactNode } from 'react';

import { Plane } from '@react-three/drei';

import type { Render3DDefaults } from '../../utils/defaults.js';

type GroundProps = {
  /** The color of an opaque, lit floor, or null for none: the page shows through. */
  color: null | string;
  /** The shadow the balls cast on the floor, or null for none. */
  shadow: null | Render3DDefaults['shadow'];
};

/** Just under the balls, and wide enough to reach the fog. */
const GROUND_LEVEL = -0.5;
const GROUND_SIZE = 500;

function GroundPlane({ children, renderOrder = 0 }: { children: ReactNode; renderOrder?: number }) {
  return (
    <Plane
      args={[GROUND_SIZE, GROUND_SIZE]}
      position={[0, GROUND_LEVEL, 0]}
      receiveShadow
      renderOrder={renderOrder}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      {children}
    </Plane>
  );
}

/**
 * The floor under the balls. By default, an invisible plane that shows only the shadow they cast: the page shows
 * through everywhere else. Drawn last (renderOrder), as it is transparent. With a color, an opaque floor lit by the
 * scene under it, which fades into the fog: a soft horizon line.
 */
function Ground({ color, shadow }: GroundProps) {
  return (
    <>
      {color !== null && (
        <GroundPlane>
          <meshStandardMaterial color={color} roughness={1} />
        </GroundPlane>
      )}
      {shadow && (
        <GroundPlane renderOrder={100000}>
          <shadowMaterial color={shadow.color} opacity={shadow.opacity} transparent />
        </GroundPlane>
      )}
    </>
  );
}

export default Ground;
