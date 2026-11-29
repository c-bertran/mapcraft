import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { normalizePath, type Plugin } from 'vite';
import { zipSync } from 'fflate';
import { PACKS, ZIP_MTIME, collect, packDir } from '../scripts/packs.ts';

const src = (p: string) => fileURLToPath(new URL(`./src/${p}`, import.meta.url));

// pnpm dev:app only: the app fetches the packs from /__packs/<zip>, zipped from the repo on each request (the src-tauri/resources
// copies are frozen at the Rust build), and a change under a pack folder tells it to reinstall them in the open map (App.vue).
const devPacks = (): Plugin => ({
  name: 'mapcraft-dev-packs',
  apply: (_, env) => env.command === 'serve' && !process.env.VITEST,
  configureServer(server) {
    server.middlewares.use('/__packs', (req, res, next) => {
      const pack = PACKS.find(([, zip]) => req.url === `/${zip}`);
      if (!pack) return next();
      res.setHeader('Content-Type', 'application/zip');
      res.end(Buffer.from(zipSync(collect(packDir(pack[0])), { mtime: ZIP_MTIME })));
    });
    const dirs = PACKS.map(([src]) => normalizePath(packDir(src)).toLowerCase() + '/');
    server.watcher.add(PACKS.map(([src]) => packDir(src)));
    let timer: ReturnType<typeof setTimeout> | undefined;
    server.watcher.on('all', (_event, file) => {
      if (!dirs.some((d) => normalizePath(file).toLowerCase().startsWith(d))) return;
      clearTimeout(timer); // one reinstall for a burst of saves (gen-brush.ts writes dozens of files)
      timer = setTimeout(() => server.ws.send({ type: 'custom', event: 'mapcraft:packs' }), 500);
    });
  },
});

export default defineConfig({
  plugins: [vue(), devPacks()],
  // Keep in sync with "paths" in tsconfig.json.
  resolve: {
    alias: {
      '@/main': fileURLToPath(new URL('.', import.meta.url)),
      '@/api': src('api'),
      '@/app': src('.'),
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
