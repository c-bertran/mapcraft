import type { Advancement, MapData } from '../mapFile.ts';
import { LATEST_VERSION } from '../versions.ts';
import { entityKeys, triggersOf } from '../../builtin/advancement/triggers/triggers.ts';
import { self, trace, txt } from './trace.ts';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

const adv = 'data/mapcraft-data/advancement';
const fns = 'data/mapcraft-data/function/advancement';

/** pack.mcmeta filter that removes the vanilla tabs (verified by boot); the pack generator writes it when the map asks. */
export const HIDE_VANILLA_FILTER = { block: [{ namespace: 'minecraft', path: 'advancement/(story|nether|end|adventure|husbandry)/.*' }] };

export interface Problem { id: number; level: 'error' | 'warning'; code: string; params?: Record<string, string | number> }

// Drops null, '', {} and [] recursively (26.2+ rejects what it does not know, and empties are never meaningful).
function clean(v: unknown): unknown {
	if (Array.isArray(v)) {
		const a = v.map(clean).filter((x) => x !== undefined);
		return a.length ? a : undefined;
	}
	if (isObj(v)) {
		const o: Obj = {};
		for (const [k, x] of Object.entries(v)) {
			const c = clean(x);
			if (c !== undefined) o[k] = c;
		}
		return Object.keys(o).length ? o : undefined;
	}
	return v === null || v === '' ? undefined : v;
}

// A string stays a string; an object keeps only its set style flags.
const text = (t: string | Obj) =>
	typeof t === 'string' ? t : Object.fromEntries(Object.entries(t).filter(([, x]) => x !== false && x !== undefined));

const version = (map: MapData) => map.info?.minecraftVersion ?? LATEST_VERSION;

// The editor stores a bare entity predicate, 26.x only loads it wrapped.
function conditions(raw: Obj | undefined, trigger: string, ver: string): Obj | undefined {
	const out = clean(raw) as Obj | undefined;
	if (!out) return undefined;
	const wrap = (p: unknown) => isObj(p) && !('type' in p) ? { type: 'minecraft:entity_properties', entity: 'this', predicate: p } : p;
	for (const k of entityKeys(trigger, ver)) if (k in out) out[k] = Array.isArray(out[k]) ? out[k].map(wrap) : wrap(out[k]);
	return out;
}

const groups = (a: Advancement): string[][] => a.requirements === 'any' ? [a.criteria.map((c) => c.name)]
	: Array.isArray(a.requirements) ? a.requirements : a.criteria.map((c) => [c.name]);

/** What the game would reject or what is silently odd; the generator skips only the files named here. */
export function problems(map: MapData): Problem[] {
	const out: Problem[] = [];
	const triggers = triggersOf(version(map));
	const bad = new Set<number>();
	for (const a of map.advancements) {
		for (const c of a.criteria) if (!(c.trigger in triggers)) { bad.add(a.id); out.push({ id: a.id, level: 'error', code: 'unknown_trigger', params: { criterion: c.name, trigger: c.trigger } }); }
		for (const c of a.criteria) {
			const known = (triggers[c.trigger] ?? []).map((f) => f.key);
			for (const k of Object.keys(c.conditions ?? {})) if (c.trigger in triggers && !known.includes(k)) out.push({ id: a.id, level: 'warning', code: 'unknown_condition', params: { criterion: c.name, key: k } });
			if (Array.isArray(a.requirements) && !a.requirements.some((g) => g.includes(c.name))) out.push({ id: a.id, level: 'warning', code: 'unused_criterion', params: { criterion: c.name } });
		}
	}
	// the skipped set grows down the tree (any order in the list)
	const skipped = (a: Advancement): boolean => bad.has(a.id) || (a.kind === 'progress' && a.parent !== undefined && ((q) => !q || skipped(q))(map.advancements.find((p) => p.id === a.parent)));
	for (const a of map.advancements) if (!bad.has(a.id) && skipped(a)) out.push({ id: a.id, level: 'error', code: 'orphan' });
	return out;
}

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
	const ver = version(map);
	const skip = new Set(problems(map).filter((p) => p.level === 'error').map((p) => p.id));
	for (const a of map.advancements) {
		if (skip.has(a.id)) continue;
		const criteria: Obj = {};
		for (const c of a.criteria) criteria[c.name] = clean({ trigger: `minecraft:${c.trigger}`, conditions: conditions(c.conditions, c.trigger, ver) });
		const p = a.kind === 'progress' ? a : undefined;
		const r = p?.rewards;
		const bg = p?.display.background;
		const out = clean({
			parent: p?.parent === undefined ? undefined : `mapcraft-data:${p.parent}`,
			display: p && {
				icon: { id: p.display.icon },
				title: text(p.display.title),
				description: text(p.display.description),
				frame: p.display.frame,
				show_toast: p.display.show_toast,
				announce_to_chat: p.display.announce_to_chat,
				hidden: p.display.hidden,
				// a full texture path is rewritten into the asset id
				// the game refuses a root without background: default to the vanilla stone one
				background: p.parent !== undefined ? undefined : (bg ?? 'minecraft:gui/advancements/backgrounds/stone').replace(/:textures\//, ':').replace(/\.png$/, ''),
			},
			criteria,
			requirements: groups(a),
			rewards: { experience: r?.experience || undefined, recipes: r?.recipes, loot: r?.loot, function: `mapcraft-data:advancement/${a.id}/done` },
		}) as Obj;
		// clean() drops empty strings, but the game refuses a display without title or description
		if (p) Object.assign(out.display as Obj, { title: text(p.display.title), description: text(p.display.description) });
		files[`${adv}/${a.id}.json`] = JSON.stringify(out);
		files[`${fns}/${a.id}/done.mcfunction`] = [
			...(a.kind === 'detector' ? [`advancement revoke @s only mapcraft-data:${a.id}`] : []),
			trace([txt(`advancement ${a.id} "${a.name}" `), self]),
			`execute at @s run function #mapcraft-data:on/advancement/${a.id}/done`,
			...(r?.function ? [`function ${r.function}`] : []),
		].join('\n') + '\n';
	}
	return { datapack: files };
}
