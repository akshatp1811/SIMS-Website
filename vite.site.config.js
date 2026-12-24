import { defineConfig } from 'vite';
// Browser code and styles for the public website.
export default defineConfig({ base: '/assets-root/', publicDir: false, build: { outDir: 'dist/site', emptyOutDir: true, manifest: true, assetsInlineLimit: 0, rollupOptions: { input: 'site/client/main.js' } } });
