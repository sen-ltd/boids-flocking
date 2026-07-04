import { defineConfig } from 'vite';

export default defineConfig({
  base: '/portfolio/boids-flocking/',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
