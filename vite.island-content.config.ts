import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

const dir = dirname(fileURLToPath(import.meta.url));

const toPx = (value: string) =>
  value.replace(/(-?(?:\d*\.)?\d+)rem(?![\w-])/g, (_match, size) => `${Number((parseFloat(size) * 16).toFixed(4))}px`);

const remToPx = {
  postcssPlugin: 'rem-to-px',
  Declaration(declaration: { value: string }) {
    if (declaration.value.includes('rem')) declaration.value = toPx(declaration.value);
  },
  AtRule(rule: { params: string }) {
    if (rule.params.includes('rem')) rule.params = toPx(rule.params);
  },
};

export const islandPostcss = () => [
  tailwindcss({ config: resolve(dir, 'tailwind.island.config.js') }),
  autoprefixer(),
  remToPx,
];

export default defineConfig({
  plugins: [react()],
  publicDir: false,
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  css: { postcss: { plugins: islandPostcss() } },
  esbuild: { charset: 'ascii' },
  build: {
    outDir: resolve(dir, 'dist/island'),
    emptyOutDir: false,
    copyPublicDir: false,
    sourcemap: false,
    lib: {
      entry: resolve(dir, 'island/content.tsx'),
      name: 'DynamicGlassIlha',
      formats: ['iife'],
      fileName: () => 'content.js',
    },
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
});
