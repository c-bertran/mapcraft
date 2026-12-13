import type { Advancement, MapData } from '../mapFile.ts';
import { LATEST_VERSION } from '../versions.ts';
import { entityKeys, triggersOf } from '../../builtin/advancement/triggers/triggers.ts';
import { self, trace, txt } from './trace.ts';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

const adv = 'data/mapcraft-data/advancement';
const fns = 'data/mapcraft-data/function/advancement';
const STONE = 'minecraft:gui/advancements/backgrounds/stone';

// Written by the pack generator when the map asks to hide the vanilla tabs.
export const HIDE_VANILLA_FILTER = { block: [{ namespace: 'minecraft', path: 'advancement/(story|nether|end|adventure|husbandry)/.*' }] };

// The vanilla files an override replaces; the tabs HIDE_VANILLA_FILTER hides.
const VANILLA = 'data/minecraft/advancement';
const HIDDEN = new RegExp(`^minecraft:${HIDE_VANILLA_FILTER.block[0].path.replace('advancement/', '')}$`);

export const advPath = (a: Advancement): string => a.kind === 'progress' && a.override ? `${VANILLA}/${a.override.id.slice(10)}.json` : `${adv}/${a.id}.json`;
const ref = (a: Advancement): string => a.kind === 'progress' && a.override ? a.override.id : `mapcraft-data:${a.id}`;

// Ours wins; objects on both sides merge.
function merge(base: Obj, top: Obj): Obj {
	const out = { ...base };
	for (const [k, x] of Object.entries(top)) out[k] = isObj(out[k]) && isObj(x) ? merge(out[k] as Obj, x) : x;
	return out;
}

interface Problem { id: number; level: 'error' | 'warning'; code: string; params?: Record<string, string | number> }

// 26.2+ rejects what it does not know, and empties are dropped, except an object under a registry id
// (`effects: { "minecraft:speed": {} }`), where {} means "any".
// `keep` holds objects left as they are (vanilla conditions).
function clean(v: unknown, keep?: Set<unknown>): unknown {
	if (keep?.has(v)) return v;
	if (Array.isArray(v)) {
		const a = v.map((x) => clean(x, keep)).filter((x) => x !== undefined);
		return a.length ? a : undefined;
	}
	if (isObj(v)) {
		const entry = (k: string, x: unknown) => clean(x, keep) ?? (k.includes(':') && isObj(x) ? {} : undefined);
		const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, entry(k, x)]).filter(([, x]) => x !== undefined));
		return Object.keys(o).length ? o : undefined;
	}
	return v === null || v === '' ? undefined : v;
}

const text = (t: string | Obj) => typeof t === 'string' ? t : Object.fromEntries(Object.entries(t).filter(([, x]) => x !== false && x !== undefined));
const version = (map: MapData) => map.info?.minecraftVersion ?? LATEST_VERSION;

// The editor stores a bare entity predicate, 26.x only loads it wrapped.
function conditions(raw: Obj | undefined, trigger: string, ver: string, keep?: Set<unknown>): Obj | undefined {
	const out = (keep ? raw && { ...raw } : clean(raw)) as Obj | undefined;
	if (out) keep?.add(out);
	if (!out) return undefined;
	const wrap = (p: unknown) => isObj(p) && !('type' in p) ? { type: 'minecraft:entity_properties', entity: 'this', predicate: p } : p;
	for (const k of entityKeys(trigger, ver)) {
		if (k in out) out[k] = Array.isArray(out[k]) ? out[k].map(wrap) : wrap(out[k]);
	}
	return out;
}

function groups(a: Advancement): string[][] {
	if (Array.isArray(a.requirements)) return a.requirements;
	return a.requirements === 'any' ? [a.criteria.map((c) => c.name)] : a.criteria.map((c) => [c.name]);
}

// What the game would reject or what is silently odd; the generator skips only the files named as errors.
export function problems(map: MapData): Problem[] {
	const out: Problem[] = [];
	const triggers = triggersOf(version(map));
	const bad = new Set<number>();
	for (const a of map.advancements) {
		for (const c of a.criteria) {
			if (!(c.trigger in triggers)) {
				bad.add(a.id);
				out.push({ id: a.id, level: 'error', code: 'unknown_trigger', params: { criterion: c.name, trigger: c.trigger } });
			}
		}
		for (const c of a.criteria) {
			const known = (triggers[c.trigger] ?? []).map((f) => f.key);
			for (const key of Object.keys(c.conditions ?? {})) {
				if (c.trigger in triggers && !known.includes(key)) out.push({ id: a.id, level: 'warning', code: 'unknown_condition', params: { criterion: c.name, key } });
			}
			if (Array.isArray(a.requirements) && !a.requirements.some((g) => g.includes(c.name))) {
				out.push({ id: a.id, level: 'warning', code: 'unused_criterion', params: { criterion: c.name } });
			}
		}
	}
	// The filter spares this pack's own files, not the vanilla parent of an override (checked on a 26.4 server).
	const overridden = new Set(map.advancements.map((a) => a.kind === 'progress' && a.override?.id));
	for (const a of map.advancements) {
		const parent = a.kind === 'progress' ? a.override?.parent : undefined;
		if (map.advancement_settings?.hide_vanilla && parent && HIDDEN.test(parent) && !overridden.has(parent)) out.push({ id: a.id, level: 'warning', code: 'override_hidden', params: { parent } });
	}
	const skipped = (a: Advancement): boolean => {
		if (bad.has(a.id)) return true;
		const parent = a.kind === 'progress' && a.parent !== undefined ? map.advancements.find((p) => p.id === a.parent) : undefined;
		return a.kind === 'progress' && a.parent !== undefined && (!parent || skipped(parent));
	};
	for (const a of map.advancements) {
		if (!bad.has(a.id) && skipped(a)) out.push({ id: a.id, level: 'error', code: 'orphan' });
	}
	return out;
}

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
	const ver = version(map);
	const skip = new Set(problems(map).filter((p) => p.level === 'error').map((p) => p.id));
	for (const a of map.advancements) {
		if (skip.has(a.id)) continue;
		const p = a.kind === 'progress' ? a : undefined;
		const keep = p?.override ? new Set<unknown>() : undefined;
		const criteria: Obj = {};
		for (const c of a.criteria) criteria[c.name] = clean({ trigger: `minecraft:${c.trigger}`, conditions: conditions(c.conditions, c.trigger, ver, keep) }, keep);
		const r = p?.rewards;
		const parent = p?.parent === undefined ? p?.override?.parent : map.advancements.find((x) => x.id === p.parent);
		const out = clean(merge(p?.override?.extra ?? {}, {
			parent: typeof parent === 'object' ? ref(parent) : parent,
			display: p && {
				icon: { id: p.display.icon },
				title: text(p.display.title),
				description: text(p.display.description),
				frame: p.display.frame,
				show_toast: p.display.show_toast,
				announce_to_chat: p.display.announce_to_chat,
				hidden: p.display.hidden,
				// A full texture path becomes the asset id; the game refuses a root without a background.
				background: parent !== undefined ? undefined : (p.display.background ?? STONE).replace(/:textures\//, ':').replace(/\.png$/, '')
			},
			criteria,
			requirements: groups(a),
			rewards: { experience: r?.experience || undefined, recipes: r?.recipes, loot: r?.loot, function: `mapcraft-data:advancement/${a.id}/done` }
		}), keep) as Obj;
		// clean() drops empty strings, but the game refuses a display without title or description.
		if (p) Object.assign(out.display as Obj, { title: text(p.display.title), description: text(p.display.description) });
		files[advPath(a)] = JSON.stringify(out);
		files[`${fns}/${a.id}/done.mcfunction`] = [
			...(a.kind === 'detector' ? [`advancement revoke @s only mapcraft-data:${a.id}`] : []),
			trace([txt(`advancement ${a.id} "${a.name}" `), self]),
			`execute at @s run function #mapcraft-data:on/advancement/${a.id}/done`,
			...(r?.function ? [`function ${r.function}`] : [])
		].join('\n') + '\n';
	}
	return { datapack: files };
}
