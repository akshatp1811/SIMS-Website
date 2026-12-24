import { defineConfig } from 'vite';
export default defineConfig({ root: 'admin', base: '/admin/', publicDir: false, build: { outDir: '../dist/admin', emptyOutDir: true, assetsInlineLimit: 0 } });
