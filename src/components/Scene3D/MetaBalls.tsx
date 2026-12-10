import type { Ref, RefObject } from 'react';
import type { Group } from 'three';

import { MarchingCube, MarchingCubes } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { Color, Mesh } from 'three';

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
  ballsRef: RefObject<(MetaBallHandle | null)[]>;
  index: number;
  options: MovementOptions;
  ref?: Ref<MetaBallHandle> | undefined;
} & MetaBallConfig;

function MetaBall({ ballsRef, color, index, options, ref, spawnMode, strength, subtract }: MetaBallProps) {
  const marchingCubeRef = useRef<Group>(null);
  const directionRef = useRef<undefined | Vector3>(undefined);
  const cubeColor = new Color(color);

  useImperativeHandle(ref, () => {
    if (!marchingCubeRef.current) throw new TypeError('The meta ball is not mounted');
    return Object.assign(marchingCubeRef.current, { strength });
  }, [strength]);

  // before the first frame, where drei adds the ball to the field: it never shows merged with the others at the origin
  useLayoutEffect(
    function spawnTheBall() {
      const marchingCube = marchingCubeRef.current;
      if (!marchingCube || directionRef.current) return;
      const initial = getInitialMetaBallMovement(strength, spawnMode, options);
      marchingCube.position.copy(initial.position);
      directionRef.current = initial.direction.clone();
    },
    [options, spawnMode, strength],
  );

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    const marchingCube = marchingCubeRef.current;
    if (!marchingCube || !directionRef.current) return;

    const otherBalls = ballsRef.current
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

/**
 * Frees the marching cubes mesh it is a child of when it unmounts: R3F never disposes a primitive, and drei's
 * MarchingCubes is one. It reaches the mesh through its own parent, as drei's ref keeps the first instance.
 */
function DisposeParentOnUnmount() {
  const groupRef = useRef<Group>(null);

  useLayoutEffect(function holdTheParentMesh() {
    const mesh = groupRef.current?.parent;
    return function disposeTheParentMesh() {
      if (!(mesh instanceof Mesh)) return;
      const { geometry, material } = mesh as Mesh;
      geometry.dispose();
      (Array.isArray(material) ? material : [material]).forEach((item) => {
        item.dispose();
      });
    };
  }, []);

  return <group ref={groupRef} />;
}

type MetaBallsProps = {
  castShadow: boolean;
  metaBalls: MetaBallConfig[];
  options: MovementOptions;
  resolution: number;
  roughness: number;
};

/**
 * The balls, melted together by marching cubes. drei maps the grid to a 2 × 2 × 2 box around the origin (-1 to 1 on
 * each axis); the balls move in the edges of the movement inside it (the default box: `DEFAULT_MOVEMENT_3D`).
 */
function MetaBalls({ castShadow, metaBalls, options, resolution, roughness }: MetaBallsProps) {
  // read by every ball in the frame loop; a removed ball's ref callback sets its slot back to null, which they skip
  const metaBallsRef = useRef<(MetaBallHandle | null)[]>([]);

  return (
    // drei builds a new mesh for a new resolution but never frees the old one: a new subtree frees it, and respawns
    // the balls in the new grid
    <MarchingCubes
      castShadow={castShadow}
      enableColors
      enableUvs={false}
      key={resolution}
      maxPolyCount={200000}
      receiveShadow
      resolution={resolution}
    >
      <DisposeParentOnUnmount />
      {metaBalls.map((metaBall, index) => (
        <MetaBall
          ballsRef={metaBallsRef}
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
