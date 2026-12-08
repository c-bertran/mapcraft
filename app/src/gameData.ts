// Vanilla lists (registries of the open map's version) and textures (read from the player's client jar on demand, never copied to disk).
// Reused by the utility, recipe and advancement editors.
import { readFile } from '@tauri-apps/plugin-fs';
import { indexZip } from './core/world/zip';
import { activeRegistries, activeVersion } from './core/versions';
import { textureOf, type Reader } from './core/textures';
import { env } from './env';

export interface GameEntry { id: string, name: string, path: string | undefined } // path is always undefined, see textureUrl
export type Kind = 'block' | 'item' | 'entity_type';

const WANT = /^(assets\/minecraft\/(lang\/en_us\.json|items\/.*\.json|models\/(item|block)\/.*\.json)|data\/minecraft\/tags\/(block|item|entity_type)\/.*\.json)$/;
type GameJar = Reader & { files: Record<string, Uint8Array> };
let jar: Promise<GameJar | undefined> | undefined;
let jarGame: string | undefined; // game folder + version the cache was built for
const urls = new Map<string, Promise<string | undefined>>();

function checkGame(): void {
  const key = `${env.game}|${activeVersion()}`;
  if (jarGame === key) return;
  jarGame = key;
  jar = undefined;
  for (const url of urls.values()) void url.then((value) => { if (value) URL.revokeObjectURL(value); });
  urls.clear();
}

/** Opened once per session (only the entries we need are inflated); undefined when the client jar is missing. */
export function gameJar(): Promise<GameJar | undefined> {
  checkGame();
  jar ??= (async () => {
    try {
      const v = activeVersion();
      const bytes = await readFile(`${env.game}/versions/${v}/${v}.jar`);
      const index = indexZip(bytes);
      const files: Record<string, Uint8Array> = {};
      for (const name of index.names) if (WANT.test(name)) files[name] = index.read(name)!;
      return {
        files,
        read: index.read,

        readJson: <T>(p: string) => (files[p] ? JSON.parse(new TextDecoder().decode(files[p])) as T : undefined)
      };
    } catch (e) {
      console.error('client jar unavailable, no textures', e);
      return undefined;
    }
  })();
  return jar;
}

/** blob: URL of an item/block texture (inflated on first ask, then cached by id), or undefined. */
export function textureUrl(id: string): Promise<string | undefined> {
  checkGame();
  let u = urls.get(id);
  if (!u) {
    u = gameJar().then((j) => {
      const png = j && textureOf(j, id);
      return png ? URL.createObjectURL(new Blob([png as BlobPart], { type: 'image/png' })) : undefined;
    });
    urls.set(id, u);
  }
  return u;
}

/** Registry list in the {id, name, path} shape the UI expects; name = en_us display name, else the id with spaces. */
export async function gameList(kind: Kind): Promise<GameEntry[]> {
  const j = await gameJar();
  const lang = j?.readJson<Record<string, string>>('assets/minecraft/lang/en_us.json') ?? {};
  const prefix = kind === 'entity_type' ? 'entity' : kind;
  return (activeRegistries()[kind] as string[]).map((id) => {
    const [ns, n] = id.split(':');
    const name = lang[`${prefix}.${ns}.${n}`] ?? (kind === 'item' ? lang[`block.${ns}.${n}`] : undefined) ?? n.replaceAll('_', ' ');
    return { id, name, path: undefined }; // images: textureUrl(id), on demand
  });
}

/** Vanilla tags as `{ kind_name: [values] }` (`#kind_name` for nested tags). */
export async function gameTags(): Promise<Record<string, string[]>> {
  const j = await gameJar();
  const out: Record<string, string[]> = {};
  for (const f of Object.keys(j?.files ?? {})) {
    const m = /^data\/minecraft\/tags\/(block|item|entity_type)\/(.*)\.json$/.exec(f);
    if (!m) continue;
    const vals = j!.readJson<{ values?: (string | { id: string })[] }>(f)?.values ?? [];
    out[`${m[1]}_${m[2].replaceAll('/', '_')}`] = vals.map((v) => {
      const s = typeof v === 'string' ? v : v.id;
      return s.startsWith('#') ? `#${m[1]}_${s.slice(1).replace(/^minecraft:/, '').replaceAll('/', '_')}` : s;
    });
  }
  return out;
}
