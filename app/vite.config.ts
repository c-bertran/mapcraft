import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { quasar, transformAssetUrls } from '@quasar/vite-plugin';

const src = (p: string) => fileURLToPath(new URL(`./src/${p}`, import.meta.url));

export default defineConfig({
  plugins: [
    vue({ template: { transformAssetUrls } }),
    quasar({ sassVariables: src('sass/theme.sass') }),
  ],
  // Keep in sync with "paths" in tsconfig.json.
  resolve: {
    alias: {
      '@/main': fileURLToPath(new URL('.', import.meta.url)),
      '@/api': src('api'),
      '@/app': src('.'),
      '@/bridge': src('bridge.ts'),
      '@/builtin': src('builtin'),
      '@/components': src('components'),
      '@/i18n': src('i18n'),
      '@/layouts': src('layouts'),
      '@/meta': src('meta.ts'),
      '@/pages': src('pages'),
      '@/router': src('router'),
      '@/store': src('store'),
      '@/types': src('types.ts'),
    },
  },
  define: { __VUE_I18N_FULL_INSTALL__: true, __VUE_I18N_LEGACY_API__: false },
  root: fileURLToPath(new URL('.', import.meta.url)),
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  build: {
    rollupOptions: {
      input: { main: 'index.html', splash: 'splash.html' },
    },
  },
});
