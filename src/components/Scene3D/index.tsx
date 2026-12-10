import { Bounds, Environment, PerspectiveCamera } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';

import type { LavaLampProps } from '../../types.js';
import type { MetaBallConfig } from './MetaBalls.js';

import { DEFAULT_BALLS, DEFAULT_STRENGTH, DEFAULT_SUBTRACT } from '../../utils/balls.js';
import { isMobileUserAgent } from '../../utils/device.js';
import { DEFAULT_MOVEMENT_3D, withMovementDefaults } from '../../utils/movementDefaults.js';
import ErrorBoundary from '../ErrorBoundary/index.js';
import CameraController from './CameraController.js';
import Ground from './Ground.js';
import Lights from './Lights.js';
import MetaBalls from './MetaBalls.js';
import RoomLight from './RoomLight.js';

export type Scene3DProps = Pick<
  LavaLampProps,
  | 'balls'
  | 'dpr'
  | 'environment'
  | 'fogColor'
  | 'lightColor'
  | 'movement'
  | 'parallax'
  | 'resolution'
  | 'roughness'
  | 'shadow'
>;

/** The defaults of the shadow and of the parallax, which `true` also stands for. */
const DEFAULT_SHADOW = { color: '#251005', opacity: 0.25 };
const DEFAULT_PARALLAX = { gyroscope: 1, pointer: 0.1 };

/** The options of a feature that is on (`true` or an object, the defaults filling its gaps), or null when off. */
function resolveToggle<T extends object>(
  value: boolean | undefined | { [K in keyof T]?: T[K] | undefined },
  defaults: T,
): null | T {
  if (value === false) return null;
  if (value === true || value === undefined) return defaults;
  const defined = Object.entries(value).filter(([, option]) => option !== undefined);
  return { ...defaults, ...(Object.fromEntries(defined) as Partial<T>) };
}

/**
 * The 3D lava lamp: three.js, loaded in a chunk of its own (components/LavaLamp), so import it only with import().
 * Transparent: no background color, the floor shows only the shadow. It throws when WebGL fails: the parent shows
 * the 2D lamp.
 */
function Scene3D({
  balls = DEFAULT_BALLS,
  dpr = [1, 1.5],
  environment,
  fogColor,
  lightColor = '#fff',
  movement,
  parallax,
  resolution,
  roughness = 1,
  shadow,
}: Scene3DProps) {
  const shadowOptions = resolveToggle(shadow, DEFAULT_SHADOW);
  const parallaxOptions = resolveToggle(parallax, DEFAULT_PARALLAX);
  const metaBalls = balls.map((ball): MetaBallConfig => ({
    color: ball.color,
    spawnMode: ball.spawnMode,
    strength: ball.strength ?? DEFAULT_STRENGTH,
    subtract: ball.subtract ?? DEFAULT_SUBTRACT,
  }));

  return (
    <Canvas dpr={dpr} gl={{ alpha: true }} shadows="percentage">
      <PerspectiveCamera fov={15} makeDefault position={[0, 0, 5]} />
      {fogColor !== undefined && <fog args={[fogColor, 5, 60]} attach="fog" />}
      {environment === undefined && <RoomLight />}
      {typeof environment === 'string' && (
        // a missing image leaves the balls lit by the lights alone, instead of dropping the scene for the 2D lamp;
        // a new URL is tried again
        <ErrorBoundary fallback={null} key={environment}>
          <Suspense fallback={null}>
            <Environment files={environment} />
          </Suspense>
        </ErrorBoundary>
      )}
      <Lights castShadow={shadowOptions !== null} color={lightColor} />
      {shadowOptions && <Ground color={shadowOptions.color} opacity={shadowOptions.opacity} />}
      {parallaxOptions && (
        <CameraController
          gyroscopeSensitivity={parallaxOptions.gyroscope}
          pointerSensitivity={parallaxOptions.pointer}
        />
      )}
      <MetaBalls
        castShadow={shadowOptions !== null}
        metaBalls={metaBalls}
        options={withMovementDefaults(movement, DEFAULT_MOVEMENT_3D)}
        resolution={resolution ?? (isMobileUserAgent() ? 60 : 100)}
        roughness={roughness}
      />
      <Bounds clip fit margin={1} maxDuration={0} observe>
        {/* zoom to fit the MarchingCubes of the lamp inside the bounds */}
        <mesh visible={false}>
          {/* simple box 1,1, same size as the MarchingCubes */}
          <boxGeometry />
        </mesh>
      </Bounds>
    </Canvas>
  );
}

export default Scene3D;
