import type { Ref, RefObject } from 'react';
import type { Group } from 'three';

import { MarchingCube, MarchingCubes } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useImperativeHandle, useRef } from 'react';
import { Color } from 'three';

import type { MovementOptions, SpawnMode } from '../../utils/metaBallMovement.js';

import { calculateMetaBallMovement, getInitialMetaBallMovement } from '../../utils/metaBallMovement.js';
import { Vector3 } from '../../utils/vector3.js';

/** A ball of the 3D lamp, with its defaults applied. */
export type MetaBallConfig = {
  color: string;
  spawnMode: SpawnMode | undefined;
  strength: number;
  subtract: number;
};

/** The 3D object of a meta ball, with the size its neighbours read to keep away from it. */
type MetaBallHandle = { strength: number } & Group;

type MetaBallProps = {
  /** The meta balls of the lamp, this one included. */
  childsRef: RefObject<(MetaBallHandle | null)[]>;
  index: number;
  options: MovementOptions;
  ref?: Ref<MetaBallHandle> | undefined;
} & MetaBallConfig;

function MetaBall({ childsRef, color, index, options, ref, spawnMode, strength, subtract }: MetaBallProps) {
  const marchingCubeRef = useRef<Group>(null);
  const directionRef = useRef<undefined | Vector3>(undefined);
  const cubeColor = new Color(color);

  useImperativeHandle(ref, () => {
    if (!marchingCubeRef.current) throw new TypeError('The meta ball is not mounted');
    return Object.assign(marchingCubeRef.current, { strength });
  }, [strength]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    const marchingCube = marchingCubeRef.current;
    if (!marchingCube) return;

    // on first render, set the position and direction of the ball
    if (!directionRef.current) {
      const initial = getInitialMetaBallMovement(strength, spawnMode, options);
      marchingCube.position.copy(initial.position);
      directionRef.current = initial.direction.clone();
    }

    const otherBalls = childsRef.current
      .filter((ball) => ball !== null)
      .filter((ball) => ball.uuid !== marchingCube.uuid)
      .map((ball) => ({ position: Vector3.from(ball.position), size: ball.strength }));

    // update the position and direction of the ball
    const { direction, position } = calculateMetaBallMovement(
      {
        direction: directionRef.current,
        index,
        otherBalls,
        position: Vector3.from(marchingCube.position),
        size: strength,
        time,
      },
      options,
    );
    marchingCube.position.copy(position);
    directionRef.current = direction.clone();
  });

  return <MarchingCube color={cubeColor} ref={marchingCubeRef} strength={strength} subtract={subtract} />;
}

type MetaBallsProps = {
  castShadow: boolean;
  metaBalls: MetaBallConfig[];
  options: MovementOptions;
  resolution: number;
  roughness: number;
};

/** The balls, melted together by marching cubes in a 1 × 1 × 1 box around the origin. */
function MetaBalls({ castShadow, metaBalls, options, resolution, roughness }: MetaBallsProps) {
  // read by every ball in the frame loop; a removed ball's ref callback sets its slot back to null, which they skip
  const metaBallsRef = useRef<(MetaBallHandle | null)[]>([]);

  return (
    <MarchingCubes
      castShadow={castShadow}
      enableColors
      enableUvs={false}
      maxPolyCount={200000}
      receiveShadow
      resolution={resolution}
    >
      {metaBalls.map((metaBall, index) => (
        <MetaBall
          childsRef={metaBallsRef}
          color={metaBall.color}
          index={index}
          key={index}
          options={options}
          ref={(el) => {
            metaBallsRef.current[index] = el;
          }}
          spawnMode={metaBall.spawnMode}
          strength={metaBall.strength}
          subtract={metaBall.subtract}
        />
      ))}
      <meshStandardMaterial fog roughness={roughness} vertexColors />
    </MarchingCubes>
  );
}

export default MetaBalls;
