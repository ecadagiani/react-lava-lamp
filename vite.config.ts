import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The peer dependencies stay imports: the app that uses the library brings its own copy
const EXTERNAL = [/^react(\/|$)/, /^react-dom(\/|$)/, /^three(\/|$)/, /^@react-three\//];

/** Builds the library (the demo has its own config in demo/) and runs the unit tests. */
export default defineConfig({
  build: {
    lib: { entry: 'src/index.ts', fileName: 'index', formats: ['es'] },
    // the consumer's bundler minifies: the published code stays readable
    minify: false,
    rolldownOptions: {
      external: EXTERNAL,
      // the 3D scene is loaded with import(): it stays a chunk of its own, downloaded only when the page draws it
      output: {
        // React Server Components (Next.js App Router) treat the entry as a client module: a server component can render
        // the lamp without a wrapper. A banner, as the bundler drops the directives at the top of the source modules
        banner: (chunk) => (chunk.isEntry ? "'use client';" : ''),
        chunkFileNames: (chunk) => (chunk.isDynamicEntry ? 'chunks/[name]-[hash].js' : 'chunks/shared-[hash].js'),
      },
    },
    target: 'es2022',
  },
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
    unstubGlobals: true,
    setupFiles: ['test/setup.ts'],
  },
});
