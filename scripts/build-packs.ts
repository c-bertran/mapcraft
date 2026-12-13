import { mkdirSync, writeFileSync } from 'node:fs';
import { zipSync } from '../app/node_modules/fflate/esm/index.mjs';
import { PACKS, ZIP_MTIME, collect, packDir } from './packs.ts';

// The zips are gitignored, so a fresh clone has no resources folder.
const out = new URL('../app/src-tauri/resources/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const [src, dest] of PACKS) {
  const zip = zipSync(collect(packDir(src)), { mtime: ZIP_MTIME });
  writeFileSync(new URL(dest, out), zip);
  console.log(dest, zip.length);
}
