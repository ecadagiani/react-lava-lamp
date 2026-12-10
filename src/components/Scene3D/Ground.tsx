import { Plane } from '@react-three/drei';

type GroundProps = {
  /** The color of the shadow. */
  color: string;
  /** The opacity of the shadow, 0-1. */
  opacity: number;
};

/**
 * An invisible floor under the balls that shows only the shadow they cast: the page shows through everywhere else.
 * Drawn last (renderOrder), as it is transparent.
 */
/** Just under the balls, and wide enough to reach the fog. */
const GROUND_LEVEL = -0.5;
const GROUND_SIZE = 500;

function Ground({ color, opacity }: GroundProps) {
  return (
    <Plane
      args={[GROUND_SIZE, GROUND_SIZE]}
      position={[0, GROUND_LEVEL, 0]}
      receiveShadow
      renderOrder={100000}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <shadowMaterial color={color} opacity={opacity} transparent />
    </Plane>
  );
}

export default Ground;
