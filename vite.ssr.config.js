import { defineConfig } from 'vite';
// Page renderer that the server imports. React runs here, not in the visitor's browser.
export default defineConfig({ publicDir: false, build: { ssr: 'site/entry.jsx', outDir: 'dist/ssr', emptyOutDir: true, rollupOptions: { output: { entryFileNames: 'entry.js' } } } });
