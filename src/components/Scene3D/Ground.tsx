import { Plane } from '@react-three/drei';

type GroundProps = {
  /** The color of the shadow. */
  color: string;
  groundLevel?: number | undefined;
  groundSize?: number | undefined;
  /** The opacity of the shadow, 0-1. */
  opacity: number;
};

/**
 * An invisible floor under the balls that shows only the shadow they cast: the page shows through everywhere else.
 * Drawn last (renderOrder), as it is transparent.
 */
function Ground({ color, groundLevel = -0.5, groundSize = 500, opacity }: GroundProps) {
  return (
    <Plane
      args={[groundSize, groundSize]}
      position={[0, groundLevel, 0]}
      receiveShadow
      renderOrder={100000}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <shadowMaterial color={color} opacity={opacity} transparent />
    </Plane>
  );
}

export default Ground;
