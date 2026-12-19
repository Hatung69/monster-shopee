import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    // Inline local fonts when exporting the standalone game.
    assetsInlineLimit: 256 * 1024,
    modulePreload: false,
    cssCodeSplit: false,
  },
});
