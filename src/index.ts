export { LavaLamp, LavaLamp as default } from './components/LavaLamp/index.js';
export { LavaLamp2D } from './components/LavaLamp2D/index.js';
export type {
  AxisRange,
  LavaLamp2DProps,
  LavaLampBall,
  LavaLampMode,
  LavaLampProps,
  MovementOptions,
  ParallaxOptions,
  SceneEdges,
  ShadowOptions,
  SpawnMode,
  Vector3Like,
} from './types.js';
export {
  DEFAULT_MOVEMENT_2D,
  DEFAULT_MOVEMENT_3D,
  DEFAULT_RENDER_2D,
  DEFAULT_RENDER_3D,
  type Render2DDefaults,
  type Render3DDefaults,
} from './utils/defaults.js';
export { canUseWebGL } from './utils/webgl.js';
