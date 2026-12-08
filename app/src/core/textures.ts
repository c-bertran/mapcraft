// Pure texture resolver over a jar-like reader. Formats: minecraft.wiki "Items model definition" and "Model".
export interface Reader {
  readJson<T>(path: string): T | undefined;
  read(path: string): Uint8Array | undefined;
}

type Json = { [k: string]: unknown };
const bare = (id: string): string => id.replace(/^minecraft:/, '');
// Preferred texture slots, first present wins; any other slot is the last resort.
const SLOTS = ['layer0', 'all', 'side', 'top', 'front', 'end', 'north', 'up', 'particle'];

// Items model definition: the first plain model id found in the (possibly nested select/condition/range_dispatch) tree.
function firstModel(node: unknown): string | undefined {
  if (!node || typeof node !== 'object') return undefined;
  const o = node as Json;
  if (typeof o.model === 'string') return o.model;
  if (typeof o.base === 'string') return o.base; // minecraft:special
  for (const v of Object.values(o)) {
    const r = firstModel(v);
    if (r) return r;
  }
  return undefined;
}

// A texture slot is a path or `#ref`, or `{sprite, force_translucent}` (redstone dust and others).
const sprite = (v: unknown): string | undefined =>
  typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as Json).sprite === 'string' ? (v as Json).sprite as string : undefined;

// Model file -> texture path, merging textures along the `parent` chain (child overrides).
function modelTexture(jar: Reader, model: string): string | undefined {
  let tex: Record<string, string> = {};
  let cur: string | undefined = bare(model);
  for (let depth = 0; cur && depth < 6; depth++) {
    const m: { parent?: string; textures?: Record<string, unknown> } | undefined = jar.readJson(`assets/minecraft/models/${cur}.json`);
    if (!m) break;
    const own: Record<string, string> = {};
    for (const [k, v] of Object.entries(m.textures ?? {})) { const s = sprite(v); if (s) own[k] = s; }
    tex = { ...own, ...tex };
    cur = m.parent ? bare(m.parent) : undefined;
  }
  let t = SLOTS.map((s) => tex[s]).find((v) => typeof v === 'string') ?? Object.values(tex).find((v) => typeof v === 'string');
  for (let i = 0; t?.startsWith('#') && i < 5; i++) t = tex[t.slice(1)];
  return t && !t.startsWith('#') ? bare(t) : undefined;
}

/** PNG bytes for an item/block id (`minecraft:stick` or `stick`), or undefined when nothing resolves. */
export function textureOf(jar: Reader, id: string): Uint8Array | undefined {
  const name = bare(id);
  const def = jar.readJson<{ model?: unknown }>(`assets/minecraft/items/${name}.json`);
  const models = [firstModel(def?.model), `item/${name}`, `block/${name}`];
  for (const m of models) {
    const tex = m && modelTexture(jar, m);
    const png = tex && jar.read(`assets/minecraft/textures/${tex}.png`);
    if (png) return png;
  }
  return undefined;
}
