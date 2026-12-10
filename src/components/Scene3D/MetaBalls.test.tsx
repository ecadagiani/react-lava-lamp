import type { ReactNode, Ref } from 'react';
import type { Group, Mesh, Vector3 } from 'three';

import { render } from '@testing-library/react';
import { Children, isValidElement } from 'react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type * as MetaBallMovement from '../../utils/metaBallMovement.js';
import type { MetaBallConfig } from './MetaBalls.js';

import { DEFAULT_MOVEMENT_3D } from '../../utils/defaults.js';
import { calculateMetaBallMovement } from '../../utils/metaBallMovement.js';

type FrameCallback = (state: { clock: { getElapsedTime: () => number } }) => void;

const { frameCallbacks, groups, loopStarts, meshes } = vi.hoisted(() => ({
  /** The useFrame callbacks of the mounted components, run by frame(). */
  frameCallbacks: new Set<{ current: FrameCallback }>(),
  /** The three.js group of each MarchingCube, in the order they mounted. */
  groups: [] as Group[],
  /** The positions of the groups each time a ball joined the frame loop, in the order they joined. */
  loopStarts: [] as Vector3[][],
  /** The three.js mesh of each MarchingCubes, in the order they were built. */
  meshes: [] as Mesh[],
}));

// fiber: only the frame loop, run by the test
vi.mock('@react-three/fiber', async () => {
  const { useLayoutEffect, useRef } = await import('react');
  return {
    useFrame: (callback: FrameCallback) => {
      const ref = useRef(callback);
      useLayoutEffect(() => {
        ref.current = callback;
      });
      // in the commit, like fiber's: the loop may run a frame before the passive effects
      useLayoutEffect(() => {
        loopStarts.push(groups.map((group) => group.position.clone()));
        frameCallbacks.add(ref);
        return () => {
          frameCallbacks.delete(ref);
        };
      }, []);
    },
  };
});

// drei: the marching cubes render their function children only (no three.js material in the DOM), in a div that stands
// for their three.js mesh, built again for a new resolution like drei's; each ball a real three.js group
vi.mock('@react-three/drei', async () => {
  const { useImperativeHandle, useMemo, useState } = await import('react');
  const { BufferGeometry, Group: ThreeGroup, Mesh: ThreeMesh, MeshStandardMaterial } = await import('three');
  return {
    MarchingCube: ({ ref }: { ref: Ref<Group> }) => {
      const [group] = useState(() => {
        const created = new ThreeGroup();
        groups.push(created);
        return created;
      });
      useImperativeHandle(ref, () => group, [group]);
      return null;
    },
    MarchingCubes: ({ children, resolution }: { children: ReactNode; resolution: number }) => {
      const mesh = useMemo(() => {
        const created = new ThreeMesh(new BufferGeometry(), new MeshStandardMaterial());
        created.name = `resolution ${resolution}`;
        meshes.push(created);
        return created;
      }, [resolution]);
      return (
        // its index, not its uuid: three draws the uuid with Math.random, which some tests fix
        <div data-mesh={meshes.indexOf(mesh)}>
          {Children.toArray(children).filter((child) => isValidElement(child) && typeof child.type === 'function')}
        </div>
      );
    },
  };
});

// the three.js parent of a three.js element rendered in the DOM (a <group>): the mesh of the marching cubes around it
beforeAll(() => {
  Object.defineProperty(HTMLUnknownElement.prototype, 'parent', {
    configurable: true,
    get(this: HTMLUnknownElement) {
      const index = this.closest<HTMLElement>('[data-mesh]')?.dataset['mesh'];
      return index === undefined ? null : meshes[Number(index)];
    },
  });
});
afterAll(() => {
  Reflect.deleteProperty(HTMLUnknownElement.prototype, 'parent');
});

vi.mock('../../utils/metaBallMovement.js', async (importOriginal) => {
  const original = await importOriginal<typeof MetaBallMovement>();
  return { ...original, calculateMetaBallMovement: vi.fn(original.calculateMetaBallMovement) };
});

const { default: MetaBalls } = await import('./MetaBalls.js');

let time = 0;
/** Runs one frame of the loop. */
function frame() {
  time += 1 / 60;
  frameCallbacks.forEach((callback) => {
    callback.current({ clock: { getElapsedTime: () => time } });
  });
}

const BALL: MetaBallConfig = { color: 'red', spawnMode: 'inside', strength: 0.4, subtract: 15 };
const renderBalls = (count: number, resolution = 20) => (
  <MetaBalls
    castShadow={false}
    metaBalls={Array.from({ length: count }, () => BALL)}
    options={DEFAULT_MOVEMENT_3D}
    resolution={resolution}
    roughness={1}
  />
);

/** Spies on the disposal of the geometry and of the material of a mesh. */
function spyOnDispose(mesh: Mesh | undefined) {
  if (!mesh || Array.isArray(mesh.material)) throw new TypeError('Expected a mesh with one material');
  return { geometry: vi.spyOn(mesh.geometry, 'dispose'), material: vi.spyOn(mesh.material, 'dispose') };
}

beforeEach(() => {
  groups.length = 0;
  loopStarts.length = 0;
  meshes.length = 0;
  time = 0;
});

describe('MetaBalls', () => {
  it('places every ball at its spawn point before the first frame', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    render(renderBalls(3));

    expect(groups).toHaveLength(3);
    // each ball was at its spawn point when it joined the frame loop, in the commit: a passive effect would be late
    expect(loopStarts).toHaveLength(3);
    loopStarts.forEach((positions, index) => {
      expect(positions[index]?.x).toBeCloseTo(0.52); // 0.9 between -0.65 and 0.65
    });
  });

  it('frees the mesh of the old grid and respawns the balls when the resolution changes', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const { rerender, unmount } = render(renderBalls(3, 20));
    frame();
    const firstDispose = spyOnDispose(meshes[0]);

    rerender(renderBalls(3, 40));

    expect(meshes).toHaveLength(2);
    expect(firstDispose.geometry).toHaveBeenCalledOnce();
    expect(firstDispose.material).toHaveBeenCalledOnce();
    // three new balls, at their spawn point in the new grid, and only them in the frame loop
    expect(groups).toHaveLength(6);
    for (const group of groups.slice(3)) expect(group.position.x).toBeCloseTo(0.52);
    expect(frameCallbacks.size).toBe(3);

    const secondDispose = spyOnDispose(meshes[1]);
    unmount();

    expect(secondDispose.geometry).toHaveBeenCalledOnce();
    expect(secondDispose.material).toHaveBeenCalledOnce();
  });

  it('keeps the other balls moving where they were when a ball is removed', () => {
    const { rerender } = render(renderBalls(3));
    frame();
    frame();
    const [first, second] = groups.map((group) => group.position.clone());

    rerender(renderBalls(2));
    expect(frameCallbacks.size).toBe(2);
    expect(groups).toHaveLength(3); // no ball was created again
    vi.mocked(calculateMetaBallMovement).mockClear();

    frame();

    // each remaining ball moved one step from where it was, away from the other one only
    expect(groups[0]?.position.distanceTo(first ?? groups[0].position)).toBeCloseTo(DEFAULT_MOVEMENT_3D.speed);
    expect(groups[1]?.position.distanceTo(second ?? groups[1].position)).toBeCloseTo(DEFAULT_MOVEMENT_3D.speed);
    const calls = vi.mocked(calculateMetaBallMovement).mock.calls;
    expect(calls).toHaveLength(2);
    for (const [ball] of calls) expect(ball.otherBalls).toHaveLength(1);
  });
});
