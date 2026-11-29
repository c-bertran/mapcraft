import { writeFileSync } from 'node:fs';
import { zipSync } from '../app/node_modules/fflate/esm/index.mjs';
import { PACKS, ZIP_MTIME, collect, packDir } from './packs.ts';

for (const [src, dest] of PACKS) {
  const zip = zipSync(collect(packDir(src)), { mtime: ZIP_MTIME });
  writeFileSync(new URL(`../app/src-tauri/resources/${dest}`, import.meta.url), zip);
  console.log(dest, zip.length);
}
