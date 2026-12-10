import type { ReactElement, ReactNode } from 'react';
import type * as Three from 'three';

import { render, screen } from '@testing-library/react';
import { Children, isValidElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { environmentFiles, three } = vi.hoisted(() => ({
  /** The `files` of each render of drei's Environment. */
  environmentFiles: [] as string[],
  /** What useThree reads: a fake renderer and a real three.js scene, new for each test. */
  three: { gl: {}, scene: undefined as Three.Scene | undefined },
}));

// fiber: a canvas that renders the components of the scene only (no three.js element in the DOM), and the state of
// the scene
vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: { children: ReactNode }) =>
    Children.toArray(children).filter((child) => isValidElement(child) && typeof child.type !== 'string'),
  useThree: (selector: (state: typeof three) => unknown) => selector(three),
}));

// drei: the environment throws for a broken image; each plane shows its material in the DOM
vi.mock('@react-three/drei', () => ({
  Bounds: () => null,
  Environment: ({ files }: { files: string }) => {
    environmentFiles.push(files);
    if (files.startsWith('broken')) throw new Error(`Could not load ${files}`);
    return <div data-files={files} data-testid="environment" />;
  },
  PerspectiveCamera: () => null,
  Plane: ({ children }: { children: ReactElement<{ color?: string; transparent?: boolean }> }) => (
    <div
      data-color={children.props.color}
      data-material={children.type}
      data-testid="plane"
      data-transparent={children.props.transparent === true}
    />
  ),
}));

// three: the studio light renders on the GPU; here it is a bare texture
vi.mock('three', async (importOriginal) => {
  const original = await importOriginal<typeof Three>();
  return {
    ...original,
    PMREMGenerator: class {
      dispose() {
        // nothing to free
      }
      fromScene() {
        return { dispose: () => undefined, texture: new original.Texture() };
      }
    },
  };
});

vi.mock('./CameraController.js', () => ({ default: () => null }));
vi.mock('./Lights.js', () => ({ default: () => null }));
vi.mock('./MetaBalls.js', () => ({ default: () => <div data-testid="balls" /> }));

const { Scene: ThreeScene, Texture } = await import('three');
const { default: Scene3D } = await import('./index.js');

/** The scene of the current test, as useThree gives it. */
function getScene() {
  if (!three.scene) throw new TypeError('No scene');
  return three.scene;
}

const getPlanes = () =>
  screen.queryAllByTestId('plane').map((plane) => ({
    color: plane.dataset['color'],
    material: plane.dataset['material'],
    transparent: plane.dataset['transparent'] === 'true',
  }));

beforeEach(() => {
  environmentFiles.length = 0;
  three.scene = new ThreeScene();
});

describe('Scene3D', () => {
  describe('the built-in studio light', () => {
    it('lights the scene, and takes its light away when it unmounts', () => {
      const { unmount } = render(<Scene3D />);
      const light = getScene().environment;
      expect(light).toBeInstanceOf(Texture);

      unmount();

      expect(getScene().environment).toBeNull();
    });

    it('leaves the environment that took its place in the scene', () => {
      const { unmount } = render(<Scene3D />);
      const hdr = new Texture();
      getScene().environment = hdr; // an HDR image, set in the same commit

      unmount();

      expect(getScene().environment).toBe(hdr);
    });

    it('is left out with an environment image, and with environment false', () => {
      const { rerender } = render(<Scene3D environment="studio.hdr" />);
      expect(getScene().environment).toBeNull();

      rerender(<Scene3D environment={false} />);
      expect(getScene().environment).toBeNull();
    });
  });

  describe('an environment image', () => {
    it('keeps the scene when the image fails, and tries again with a new URL', () => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined); // React logs the error it hands to the boundary
      const { rerender } = render(<Scene3D environment="broken.hdr" />);

      expect(environmentFiles).toContain('broken.hdr');
      expect(screen.queryByTestId('environment')).toBeNull();
      expect(screen.getByTestId('balls')).toBeDefined();
      expect(getPlanes()).not.toHaveLength(0);

      rerender(<Scene3D environment="studio.hdr" />);

      expect(screen.getByTestId('environment').dataset['files']).toBe('studio.hdr');
      expect(screen.getByTestId('balls')).toBeDefined();
    });
  });

  describe('ground', () => {
    it('draws an opaque floor of its color', () => {
      render(<Scene3D ground="#bfe3f2" shadow={false} />);

      expect(getPlanes()).toStrictEqual([{ color: '#bfe3f2', material: 'meshStandardMaterial', transparent: false }]);
    });

    it('draws no floor when false, but the plane of the shadow', () => {
      render(<Scene3D ground={false} />);

      expect(getPlanes()).toStrictEqual([{ color: '#251005', material: 'shadowMaterial', transparent: true }]);
    });
  });
});
