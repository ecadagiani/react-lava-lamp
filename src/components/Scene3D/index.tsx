import { Bounds, Environment, PerspectiveCamera } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';

import type { LavaLampProps } from '../../types.js';
import type { MetaBallConfig } from './MetaBalls.js';

import { DEFAULT_BALLS } from '../../utils/balls.js';
import { isMobileUserAgent } from '../../utils/device.js';
import { DEFAULT_MOVEMENT_3D, DEFAULT_RENDER_3D, resolveToggle, withDefaults } from '../../utils/defaults.js';
import ErrorBoundary from '../ErrorBoundary/index.js';
import CameraController from './CameraController.js';
import Ground from './Ground.js';
import Lights from './Lights.js';
import MetaBalls from './MetaBalls.js';
import RoomLight from './RoomLight.js';

/** The props of the lamp that the 3D scene uses: all but those of the container and of the 2D lamp. */
export type Scene3DProps = Omit<LavaLampProps, 'blur' | 'className' | 'mode' | 'movement2d' | 'style'>;

/**
 * The 3D lava lamp: three.js, loaded in a chunk of its own (components/LavaLamp), so import it only with import().
 * Transparent by default: no background color, the floor shows only the shadow. It throws when WebGL fails: the parent shows
 * the 2D lamp.
 */
function Scene3D({
  balls = DEFAULT_BALLS,
  dpr = DEFAULT_RENDER_3D.dpr,
  environment,
  fogColor,
  ground = false,
  lightColor = DEFAULT_RENDER_3D.lightColor,
  movement3d,
  parallax,
  resolution,
  roughness = DEFAULT_RENDER_3D.roughness,
  shadow,
}: Scene3DProps) {
  const shadowOptions = resolveToggle(shadow, DEFAULT_RENDER_3D.shadow);
  const parallaxOptions = resolveToggle(parallax, DEFAULT_RENDER_3D.parallax);
  const metaBalls = balls.map((ball): MetaBallConfig => ({
    color: ball.color,
    spawnMode: ball.spawnMode,
    strength: ball.strength ?? DEFAULT_RENDER_3D.ball.strength,
    subtract: ball.subtract ?? DEFAULT_RENDER_3D.ball.subtract,
  }));

  return (
    <Canvas dpr={typeof dpr === 'number' ? dpr : [dpr[0], dpr[1]]} gl={{ alpha: true }} shadows="percentage">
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
      <Ground color={ground === false ? null : ground} shadow={shadowOptions} />
      {parallaxOptions && (
        <CameraController
          gyroscopeSensitivity={parallaxOptions.gyroscope}
          pointerSensitivity={parallaxOptions.pointer}
        />
      )}
      <MetaBalls
        castShadow={shadowOptions !== null}
        metaBalls={metaBalls}
        options={withDefaults(movement3d, DEFAULT_MOVEMENT_3D)}
        resolution={resolution ?? DEFAULT_RENDER_3D.resolution[isMobileUserAgent() ? 'mobile' : 'desktop']}
        roughness={roughness}
      />
      <Bounds clip fit margin={1} maxDuration={0} observe>
        {/* the camera fits an invisible 1 × 1 × 1 box around the origin, without extra room (margin 1): the balls move in
            a wider box, and reach the sides of the frame */}
        <mesh visible={false}>
          <boxGeometry />
        </mesh>
      </Bounds>
    </Canvas>
  );
}

export default Scene3D;
