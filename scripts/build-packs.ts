import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { zipSync } from '../app/node_modules/fflate/esm/index.mjs';

const SKIP = /^(spyglass\.json|\.github|gen|README.*)$/i;

function collect(root: string, dir = '', out: Record<string, Uint8Array> = {}): Record<string, Uint8Array> {
  const entries = readdirSync(`${root}/${dir}`, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const e of entries) {
    // dev-only files are skipped at the pack root only
    if (!dir && SKIP.test(e.name)) continue;
    const rel = dir + e.name;
    if (e.isDirectory()) collect(root, `${rel}/`, out);
    else out[rel] = readFileSync(`${root}/${rel}`);
  }
  return out;
}

for (const [src, dest] of [['datapack', 'datapack.zip'], ['datapack-editor', 'datapack-editor.zip'], ['resource-pack', 'resourcepack.zip']]) {
  // fixed mtime keeps the zip byte-identical between runs
  const zip = zipSync(collect(new URL(`../${src}`, import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), { mtime: new Date(2000, 0, 1) });
  writeFileSync(new URL(`../app/src-tauri/resources/${dest}`, import.meta.url), zip);
  console.log(dest, zip.length);
}
