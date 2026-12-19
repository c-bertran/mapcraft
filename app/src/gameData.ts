import { readFile } from '@tauri-apps/plugin-fs';
import { indexZip } from './core/world/zip';
import { activeRegistries, activeVersion } from './core/versions';
import { textureOf, type Reader } from './core/textures';
import { env } from './env';

export interface GameEntry { id: string, name: string, path: string | undefined }
export type Kind = 'block' | 'item' | 'entity_type';

const TAG = /^data\/minecraft\/tags\/(block|item|entity_type)\/(.*)\.json$/;
type GameJar = Reader & { names: string[] };
let jar: Promise<GameJar | undefined> | undefined;
let jarGame: string | undefined;
const urls = new Map<string, Promise<string | undefined>>();

function checkGame(): void {
  const key = `${env.game}|${activeVersion()}`;
  if (jarGame === key) return;
  jarGame = key;
  jar = undefined;
  urls.clear();
}

export function gameJar(): Promise<GameJar | undefined> {
  checkGame();
  jar ??= (async () => {
    try {
      const v = activeVersion();
      const bytes = await readFile(`${env.game}/versions/${v}/${v}.jar`);
      const index = indexZip(bytes);
      const decoder = new TextDecoder();
      const json = new Map<string, unknown>();
      return {
        names: [...index.names],
        read: index.read,
        readJson: <T>(p: string) => {
          if (!json.has(p)) {
            const b = index.read(p);
            json.set(p, b ? JSON.parse(decoder.decode(b)) : undefined);
          }
          return json.get(p) as T | undefined;
        }
      };
    } catch (e) {
      console.error('client jar unavailable, no textures', e);
      return undefined;
    }
  })();
  return jar;
}

function dataUrl(png: Uint8Array): string {
  let s = '';
  for (let i = 0; i < png.length; i += 0x8000) s += String.fromCharCode(...png.subarray(i, i + 0x8000));
  return `data:image/png;base64,${btoa(s)}`;
}

export function textureUrl(id: string): Promise<string | undefined> {
  checkGame();
  let u = urls.get(id);
  if (!u) {
    u = gameJar().then((j) => {
      const png = j && textureOf(j, id);
      return png ? dataUrl(png) : undefined;
    });
    urls.set(id, u);
  }
  return u;
}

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

export async function gameTags(): Promise<Record<string, string[]>> {
  const j = await gameJar();
  const out: Record<string, string[]> = {};
  for (const f of j?.names ?? []) {
    const m = TAG.exec(f);
    if (!m) continue;
    const vals = j!.readJson<{ values?: (string | { id: string })[] }>(f)?.values ?? [];
    out[`${m[1]}_${m[2].replaceAll('/', '_')}`] = vals.map((v) => {
      const s = typeof v === 'string' ? v : v.id;
      return s.startsWith('#') ? `#${m[1]}_${s.slice(1).replace(/^minecraft:/, '').replaceAll('/', '_')}` : s;
    });
  }
  return out;
}

// The real ids (#minecraft:enchantable/armor) of the vanilla tags of one registry, sorted.
export async function gameTagIds(kind: 'block' | 'item' | 'entity_type'): Promise<string[]> {
  const j = await gameJar();
  return (j?.names ?? []).flatMap((f) => {
    const m = TAG.exec(f);
    return m && m[1] === kind ? [`#minecraft:${m[2]}`] : [];
  }).sort();
}

const ADV = /^data\/minecraft\/advancement\/((?!recipes\/).*)\.json$/;

// Vanilla advancement ids (recipe unlocks left out), sorted.
export async function vanillaAdvancements(): Promise<string[]> {
  const j = await gameJar();
  return (j?.names ?? []).flatMap((f) => ADV.exec(f)?.[1] ?? []).sort().map((p) => `minecraft:${p}`);
}

export async function vanillaAdvancement(id: string): Promise<{ raw: Record<string, unknown>, lang: Record<string, string> } | undefined> {
  const j = await gameJar();
  const raw = j?.readJson<Record<string, unknown>>(`data/minecraft/advancement/${id.replace(/^minecraft:/, '')}.json`);
  return raw && { raw, lang: j!.readJson<Record<string, string>>('assets/minecraft/lang/en_us.json') ?? {} };
}
