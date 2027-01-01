# react-lava-lamp

[![The lava lamp in 3D over a light page](docs/screenshot.png)](https://ecadagiani.github.io/react-lava-lamp/)

A transparent lava lamp background for React. Moving meta-balls in 3D (three.js marching cubes), with a light 2D fallback (CSS blobs and an SVG goo filter).

**[Live demo](https://ecadagiani.github.io/react-lava-lamp/)**: tune every option and copy the props as JSX.

## Features

- **3D meta-balls** that melt into each other, rendered with [@react-three/fiber](https://github.com/pmndrs/react-three-fiber) and the marching cubes of [drei](https://github.com/pmndrs/drei).
- **2D fallback** without three.js, when the browser has no WebGL 2, when the 3D code fails to load, or when the 3D scene throws.
- **Transparent** by default: no background, and a transparent floor that only carries the soft shadow of the balls. The lamp sits over whatever your page paints. `ground` makes the floor opaque, for a soft horizon line.
- **Lazy 3D**: the 3D code is a separate chunk, loaded with `import()`. A page that draws in 2D never downloads three.js.
- **Respects `prefers-reduced-motion`**, **SSR-safe**, fully typed, no runtime dependencies.

## Install

```sh
npm install react-lava-lamp
```

The 3D stack is a set of peer dependencies. Install them if your app does not have them yet:

```sh
npm install react react-dom three @react-three/fiber @react-three/drei
```

| Peer dependency      | Version     |
| -------------------- | ----------- |
| `react`, `react-dom` | `^19.0.0`   |
| `three`              | `>=0.170.0` |
| `@react-three/fiber` | `^9.0.0`    |
| `@react-three/drei`  | `^10.0.0`   |

The package is ESM only.

Tested with three 0.187, @react-three/fiber 9.8 and @react-three/drei 10.7; the `three` range stays open. With three 0.183 and later, fiber 9.8 logs a warning when the 3D scene starts, `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.`: it comes from fiber, not from the lamp, and does no harm.

## Quick start

The lamp fills its positioned parent (`position: absolute; inset: 0`). You position the wrapper. For a full-page background, put it in a fixed layer behind your content:

```tsx
import { LavaLamp } from 'react-lava-lamp';

export function App() {
  return (
    <>
      {/* The page color shows through the lamp */}
      <div style={{ position: 'fixed', inset: 0, zIndex: -1, background: '#f6f1ea' }}>
        <LavaLamp
          balls={[{ color: '#e86a5f' }, { color: '#e8a05f' }, { color: '#e85fa8' }, { color: '#e8c55f' }]}
          fogColor="#f6f1ea"
        />
      </div>
      <main>Your content</main>
    </>
  );
}
```

The lamp lets clicks through (`pointer-events: none`). `LavaLamp` is also the default export.

## 3D and 2D

[![The 2D lava lamp](docs/screenshot-2d.png)](https://ecadagiani.github.io/react-lava-lamp/?mode=2d)

With `mode="auto"` (the default), the lamp:

1. checks once if the browser can create a WebGL 2 context (`canUseWebGL()`, also exported);
2. draws in 2D if it cannot, and never downloads the 3D code;
3. otherwise loads the 3D chunk and draws the 3D scene;
4. falls back to 2D if the chunk fails to load, or if the scene throws (for example when WebGL fails to start).

A scene that threw is tried again when `mode` changes. A chunk that failed to load stays in 2D until the page reloads.

`mode="3d"` skips the WebGL check. It still falls back to 2D on an error. `mode="2d"` always draws in 2D and never downloads the 3D code.

The 2D lamp is also exported on its own as `LavaLamp2D`. It takes `balls`, `blur`, `className`, `style` and `movement`, the overrides of the 2D movement (`movement2d` on `LavaLamp`).

The 2D blobs take the `color` (or `color2d`), `size` and `spawnMode` of each ball. The goo filter melts blobs of different colors with sharp seams: one color, or one hue with small variations, looks best.

## Props

All props are optional. They are all direct props of `<LavaLamp>`: the three tables below split them only for clarity. `<LavaLamp2D>` takes the props for all modes but `mode`, and the 2D props, with `movement` in place of `movement2d`.

### All modes

| Prop        | Type                      | Default                            | Description                                                 |
| ----------- | ------------------------- | ---------------------------------- | ----------------------------------------------------------- |
| `balls`     | `readonly LavaLampBall[]` | 3 balls (indianred, skyblue, teal) | The balls to draw. See [Balls](#balls).                     |
| `mode`      | `'auto' \| '3d' \| '2d'`  | `'auto'`                           | Which renderer draws the lamp. See [3D and 2D](#3d-and-2d). |
| `className` | `string`                  |                                    | Class of the container.                                     |
| `style`     | `CSSProperties`           |                                    | Merged over the style of the container.                     |

### 3D only

| Prop          | Type                                                  | Default                               | Description                                                                                                                                                        |
| ------------- | ----------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `movement3d`  | `Partial<MovementOptions>`                            | `DEFAULT_MOVEMENT_3D`                 | Overrides of the 3D movement. See [Movement](#movement).                                                                                                           |
| `resolution`  | `number`                                              | `100` (`60` on mobile)                | Size of the marching cubes grid. Higher is smoother and slower.                                                                                                    |
| `roughness`   | `number`                                              | `1`                                   | Roughness of the material, from `0` (glossy) to `1` (matte).                                                                                                       |
| `lightColor`  | `string`                                              | `'#ffffff'`                           | Color of the lights.                                                                                                                                               |
| `fogColor`    | `string`                                              | no fog                                | Color of a distance fog (near 5, far 60). Use your page color.                                                                                                     |
| `environment` | `string \| false`                                     | built-in studio light                 | URL of an equirectangular `.hdr` image to light the balls, or `false` for the lights alone (darker balls).                                                         |
| `ground`      | `string \| false`                                     | `false`                               | Color of an opaque, lit floor, faded by the fog: a soft horizon line. By default the floor is transparent and only carries the shadows. See [3D floor](#3d-floor). |
| `shadow`      | `boolean \| { color?: string; opacity?: number }`     | `{ color: '#251005', opacity: 0.25 }` | Soft shadow of the balls on the floor, transparent or `ground`. `false` removes it.                                                                                |
| `parallax`    | `boolean \| { pointer?: number; gyroscope?: number }` | `{ pointer: 0.1, gyroscope: 1 }`      | The camera follows the pointer (desktop) or the tilt of the phone. `false` keeps it still.                                                                         |
| `dpr`         | `number \| readonly [number, number]`                 | `[1, 1.5]`                            | Device pixel ratio of the canvas, or its `[min, max]` range.                                                                                                       |

### 2D only

| Prop         | Type                       | Default               | Description                                                                           |
| ------------ | -------------------------- | --------------------- | ------------------------------------------------------------------------------------- |
| `movement2d` | `Partial<MovementOptions>` | `DEFAULT_MOVEMENT_2D` | Overrides of the 2D movement (`movement` on `LavaLamp2D`). See [Movement](#movement). |
| `blur`       | `number`                   | `10`                  | `stdDeviation` of the goo filter blur. Higher melts the blobs together more.          |

The defaults of the rendering are exported, frozen, as `DEFAULT_RENDER_3D` (`ball` strength and subtract, `dpr`, `lightColor`, `parallax`, `resolution` on `desktop` and `mobile`, `roughness`, `shadow`) and `DEFAULT_RENDER_2D` (`blur`):

```tsx
import { DEFAULT_RENDER_3D, LavaLamp } from 'react-lava-lamp';

<LavaLamp shadow={{ opacity: DEFAULT_RENDER_3D.shadow.opacity * 2 }} />;
```

The built-in studio light is three's `RoomEnvironment`, rendered once on the GPU. Nothing is downloaded. A failing `environment` URL keeps the 3D scene: the balls are lit by the lights alone. @react-three/fiber 9 still reports the caught error globally (its `onCaughtError` is `reportError`, which fires a window `error` event), so your error monitoring sees it.

## Balls

Each ball of `balls` is a `LavaLampBall`. Only `color` is required:

| Field       | Type                                | Default                                      | Description                                                                                                                                          |
| ----------- | ----------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `color`     | `string`                            | required                                     | Any CSS color.                                                                                                                                       |
| `spawnMode` | `'center' \| 'inside' \| 'outside'` | `'inside'`                                   | Where a new ball appears. `'center'`: at the center. `'inside'`: anywhere inside the edges. `'outside'`: just outside the edges, heading in.         |
| `strength`  | `number`                            | `0.4`                                        | 3D: size of the ball in the marching cubes field. It is also its size in the movement maths (edges and bounces).                                     |
| `subtract`  | `number`                            | `15`                                         | 3D: how fast the field of the ball fades. Higher is a smaller, sharper ball.                                                                         |
| `size`      | `number`                            | between `100` and `300`, varied by the index | 2D: width and height of the blob, in px.                                                                                                             |
| `color2d`   | `string`                            | `color`                                      | 2D: color of the blob, in place of `color`. The same `color2d` on every ball keeps varied colors in 3D and avoids the seams of the goo filter in 2D. |

Without `balls`, the lamp draws three balls, indianred, skyblue and teal, with the default options. A bare `<LavaLamp2D />` draws these three blobs too.

```tsx
<LavaLamp
  balls={[
    { color: '#e86a5f', strength: 0.6 },
    { color: '#e8a05f', spawnMode: 'center' },
  ]}
/>
```

The defaults of `strength` and `subtract` are exported in `DEFAULT_RENDER_3D.ball`.

Adding or removing a ball keeps the others where they are. A ball is identified by its index.

## Movement

Each ball moves at a constant speed. Its direction changes with a slow wavy noise, a pull towards the center, a push away from the other balls and a push back from the edges. The 3D scene and the 2D lamp have their own defaults, as they move in different spaces:

- **3D**: a box of about 1.7 × 1.2 × 1.45 units around the origin, framed by the camera. One step per frame.
- **2D**: the `[0, 1]` square of the container (fractions of its width and height). 100 steps per second, whatever the frame rate.

Pass only the options you want to change. They are merged over the defaults. `edges` and `center` are replaced as a whole.

| Option                     | Description                                                                     | 3D default                              | 2D default                   |
| -------------------------- | ------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------- |
| `speed`                    | Distance a ball travels at each step.                                           | `0.001`                                 | `0.0002`                     |
| `noiseScale`               | Strength of the wavy drift.                                                     | `0.005`                                 | `0`                          |
| `centeringForce`           | Pull towards `center`. Stronger when far, and when moving away.                 | `0.001`                                 | `0.000002`                   |
| `center`                   | The point the balls are pulled towards.                                         | `{ x: 0, y: 0, z: 0 }`                  | `{ x: 0.5, y: 0.5, z: 0.5 }` |
| `bounceForce`              | Push away from the other balls.                                                 | `0.01`                                  | `1`                          |
| `bounceThreshold`          | Distance between balls (added to their sizes) under which they push each other. | `-0.75`                                 | `0.25`                       |
| `edges`                    | The box the balls move in: `{ x, y, z }`, each `{ min, max }`.                  | x `±0.85`, y `±0.6`, z `-0.85` to `0.6` | `0` to `1` on each axis      |
| `edgeDistanceThreshold`    | Distance to an edge from which it pushes the ball back.                         | `0.15`                                  | `0.05`                       |
| `edgeRepulsionForce`       | Push back from the edges.                                                       | `0.05`                                  | `0.01`                       |
| `clampToEdges`             | Keep the balls strictly inside the edges.                                       | `false`                                 | `false`                      |
| `directionChangeThreshold` | Change of direction (0-1, 1 is a U-turn) from which it is smoothed.             | `0.75`                                  | `0.75`                       |
| `directionSmoothingFactor` | How much of the previous direction a smoothed turn keeps (0-1).                 | `0.3`                                   | `0.3`                        |

The defaults are exported as `DEFAULT_MOVEMENT_3D` and `DEFAULT_MOVEMENT_2D`:

```tsx
import { DEFAULT_MOVEMENT_3D, LavaLamp } from 'react-lava-lamp';

<LavaLamp movement3d={{ speed: DEFAULT_MOVEMENT_3D.speed * 2, noiseScale: 0.01 }} />;
```

## 3D floor

By default the floor is transparent: it only carries the shadows of the balls (a shadow catcher), and your page shows through it. Give `ground` a color, usually your page color with the same `fogColor`, to make it an opaque, lit floor of that color. The fog fades it into the distance, which draws a soft horizon line:

```tsx
<LavaLamp fogColor="#bfe3f2" ground="#bfe3f2" />
```

The floor is a plane of 500 × 500 units, just under the balls. With `ground`, the lamp is no longer transparent below the horizon. `shadow={false}` removes the shadows: the default floor then shows nothing.

## Reduced motion

When the visitor asks for reduced motion (`prefers-reduced-motion: reduce`), the lamp renders an empty container. Nothing moves, and the 3D code is not downloaded. The page color shows. The lamp follows the setting live.

## SSR and Next.js

The library touches no browser API at import time. On the server, the lamp renders its empty container. The browser fills it after hydration, so the markup matches.

The built entry starts with `'use client'`: with React Server Components (the Next.js App Router), the lamp is a Client Component, which a Server Component can render as is. Its props are plain data, so they cross the boundary:

```tsx
// app/layout.tsx, a Server Component
import { LavaLamp } from 'react-lava-lamp';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div style={{ position: 'fixed', inset: 0, zIndex: -1 }}>
          <LavaLamp />
        </div>
        {children}
      </body>
    </html>
  );
}
```

The other exports (`DEFAULT_MOVEMENT_3D`, `DEFAULT_RENDER_3D`, `canUseWebGL`…) are client values too: a Server Component gets a reference, not the value. Read them in a Client Component (a file with `'use client'`).

## Performance tips

- **Ball count**: each ball adds work to the marching cubes and to the bounces between balls (quadratic). Stay under 20 or so.
- **`resolution`**: the cost of the marching cubes grows with its cube. `60` to `80` is often enough for soft balls. It is `60` on mobile by default.
- **`dpr`**: the canvas renders at up to 1.5× the CSS pixels. Use `dpr={1}` on slow devices.
- **`shadow={false}`** saves the shadow pass.
- **`mode="2d"`** is the lightest: a few divs and one SVG filter, no three.js.
- The 3D chunk of the library is small. three.js, fiber and drei weigh about 1 MB minified (about 270 KB gzipped) in the app that loads them.

## Browser support

- **3D**: browsers with WebGL 2 (all evergreen browsers).
- **2D**: browsers with CSS `inset`, `filter: url()` on HTML elements and SVG filters (all evergreen browsers).
- **iOS**: Safari gives the tilt of the device only with the permission of the visitor, and asks for it only from a tap. The lamp asks when it mounts, which works only once the page has the permission: request it from a tap of your own before the lamp mounts (or remount the lamp after it, with a new `key`). Without it, the camera stays still.

  ```tsx
  // in the click handler of a button, before rendering the lamp
  const OrientationEvent = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<PermissionState> };
  await OrientationEvent.requestPermission?.();
  ```

- **iPadOS** reports a desktop user agent: an iPad gets the pointer parallax, not the gyroscope.

## Development

```sh
npm ci
npm run dev    # the demo, on http://localhost:3510/react-lava-lamp/
npm run check  # format, lint, types, tests, builds
```

Publish with `npm run release`, which runs the checks and builds first. `.npmrc` disables `prepack`, so `npm publish` alone would publish a missing or old `dist/`.

Node 24 and npm 11.10 or newer. The demo imports the library from `src/`.

## Credits

- Extracted from the background of [Eden Cadagiani's CV](https://ecadagiani.fr).
- The 2D version is inspired by [this CodePen](https://codepen.io/404ryannotfound/pen/gOpXpMM) by [404ryannotfound](https://github.com/404ryannotfound).
- Built on [three.js](https://threejs.org), [@react-three/fiber](https://github.com/pmndrs/react-three-fiber) and [@react-three/drei](https://github.com/pmndrs/drei).

## License

[MIT](LICENSE) © 2026 Eden Cadagiani
