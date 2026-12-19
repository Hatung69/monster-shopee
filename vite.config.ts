import { defineConfig } from 'vite';

if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'host-local-coop') {
  // Public relay URL for this branch's preview. A configured environment variable takes precedence.
  process.env.VITE_COOP_RELAY_URL ??= 'wss://monster-shopee-relay.jumpy-secure.workers.dev/rooms';
}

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
