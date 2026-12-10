import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

/**
 * The demo, published on GitHub Pages under /react-lava-lamp/. It imports the library from its source, so a change
 * shows at once.
 */
export default defineConfig({
  base: '/react-lava-lamp/',
  // three.js, @react-three/fiber and drei make a chunk of about 1 MB, loaded only when the page draws in 3D
  build: { chunkSizeWarningLimit: 1200 },
  plugins: [react()],
  resolve: {
    alias: { 'react-lava-lamp': fileURLToPath(new URL('../src/index.ts', import.meta.url)) },
  },
  server: { port: 3510, strictPort: true },
  preview: { port: 3510, strictPort: true },
});
