import { existsSync } from 'fs';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { islandPostcss } from './vite.island-content.config';

const dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(dir, 'island');
const background = resolve(root, 'background.ts');
const guard = resolve(root, 'guard.ts');
const pages = ['popup.html', 'welcome.html', 'privacy.html']
  .map((page) => resolve(root, page))
  .filter((page) => existsSync(page));

export default defineConfig({
  root,
  base: './',
  publicDir: 'public',
  plugins: [react()],
  css: { postcss: { plugins: islandPostcss() } },
  build: {
    outDir: resolve(dir, 'dist/island'),
    emptyOutDir: true,
    sourcemap: false,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: [...pages, background, guard],
      output: {
        entryFileNames: (chunk) => {
          if (chunk.facadeModuleId === background) return 'background.js';
          return chunk.facadeModuleId === guard ? 'guard.js' : 'assets/[name]-[hash].js';
        },
      },
    },
  },
});
