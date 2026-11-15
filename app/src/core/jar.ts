import { unzipSync } from 'fflate';

// unzipSync reads the central directory and inflates only entries the filter accepts,
// so no hand-written zip reader is needed. Each call re-walks the directory (cheap).
export function openJar(data: Uint8Array) {
  const names = (prefix = ''): string[] => {
    const out: string[] = [];
    unzipSync(data, { filter: (f) => { if (f.name.startsWith(prefix) && !f.name.endsWith('/')) out.push(f.name); return false; } });
    return out;
  };
  try {
    names(); // validate the zip up front
  } catch (e) {
    throw new Error(`Not a valid jar/zip file: ${e instanceof Error ? e.message : String(e)}`);
  }
  const read = (path: string): Uint8Array | undefined =>
    unzipSync(data, { filter: (f) => f.name === path })[path];
  const readText = (path: string): string | undefined => {
    const b = read(path);
    return b && new TextDecoder().decode(b);
  };
  const readJson = <T>(path: string): T | undefined => {
    const t = readText(path);
    return t === undefined ? undefined : (JSON.parse(t) as T);
  };
  return { list: names, read, readText, readJson };
}

export type Jar = ReturnType<typeof openJar>;

export interface PackVersion {
  data_major: number;
  data_minor: number;
  resource_major: number;
  resource_minor: number;
}

export function packVersion(jar: Jar): PackVersion {
  const v = jar.readJson<{ pack_version?: Partial<PackVersion> }>('version.json');
  if (!v) throw new Error('version.json not found in jar');
  const p = v.pack_version;
  if (!p || typeof p !== 'object') throw new Error('version.json has no pack_version');
  const keys = ['data_major', 'data_minor', 'resource_major', 'resource_minor'] as const;
  for (const k of keys) {
    if (typeof p[k] !== 'number') throw new Error(`version.json pack_version.${k} is missing or not a number`);
  }
  return p as PackVersion;
}
