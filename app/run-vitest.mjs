import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
process.chdir(realpathSync.native('.'));
await import(pathToFileURL(realpathSync.native('node_modules/vitest/vitest.mjs')).href);
