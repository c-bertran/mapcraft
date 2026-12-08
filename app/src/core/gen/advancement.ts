import type { MapData } from '../mapFile.ts';
import { registriesOf } from '../versions.ts';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

// Trigger fields that are context-aware entity predicates: the editor stores a bare predicate, 26.x wants it wrapped.
const context = new Set(['player', 'entity', 'child', 'parent', 'partner', 'villager', 'zombie', 'source', 'lightning', 'bystander', 'projectile']);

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

const slug = (s: unknown) => String(s).toLowerCase().replace(/[^a-z0-9_.-]+/g, '_') || 'advancement';

// Editor text model {text, color, bold...}: a false style flag is the default, not a field.
const text = (t: unknown) => isObj(t) ? Object.fromEntries(Object.entries(t).filter(([, v]) => v !== false)) : t;

function conditions(raw: unknown): Obj | undefined {
	if (!isObj(raw)) return undefined;
	let flat: Obj = raw;
	if ('__at_root__' in raw) { // pre-26 editor files: sub-objects whose keys live at the root
		flat = {};
		for (const [k, v] of Object.entries(raw)) if (k !== '__at_root__' && isObj(v)) Object.assign(flat, v);
	}
	const out = clean(flat) as Obj | undefined;
	if (!out) return undefined;
	const wrap = (p: unknown) => isObj(p) && !('type' in p) ? { type: 'minecraft:entity_properties', entity: 'this', predicate: p } : p;
	for (const k of context) out[k] = wrap(out[k]);
	if (Array.isArray(out.victims)) out.victims = out.victims.map(wrap); // list of entity predicates
	return out;
}

function file(node: Obj, parent: string | undefined, background: unknown, triggers: Set<string>): string | undefined {
	const d = isObj(node.data) ? node.data : {};
	const criteria: Obj = {};
	for (const c of Array.isArray(d.criteria) ? d.criteria : []) {
		if (!isObj(c) || !c.name || !triggers.has(`minecraft:${c.trigger}`)) continue; // unknown trigger: dropped
		criteria[String(c.name)] = clean({ trigger: `minecraft:${c.trigger}`, conditions: conditions(c.conditions) });
	}
	if (!Object.keys(criteria).length) return undefined; // the game rejects an advancement without criteria
	const requirements = (Array.isArray(d.requirements) ? d.requirements : [])
		.map((g: unknown) => (Array.isArray(g) ? g : []).filter((n) => n in criteria))
		.filter((g: unknown[]) => g.length);
	const dis = isObj(d.display) ? d.display : {};
	const icon = isObj(dis.icon) ? dis.icon.item : undefined;
	const showDisplay = !d.utility && dis.title && dis.description && icon;
	const rewards = isObj(d.rewards) ? d.rewards : {};
	return JSON.stringify(clean({
		parent,
		display: showDisplay ? {
			icon: { id: icon },
			title: text(dis.title),
			description: text(dis.description),
			frame: dis.frame,
			show_toast: dis.show_toast,
			announce_to_chat: dis.announce_to_chat,
			hidden: dis.hidden,
			// the editor keeps a full texture path, the game wants the asset id
			background: parent || typeof background !== 'string' ? undefined : background.replace(/:textures\//, ':').replace(/\.png$/, ''),
		} : undefined,
		criteria,
		requirements,
		rewards: { recipes: rewards.recipes, loot: rewards.loot, experience: rewards.experience || undefined, function: rewards.function },
	}));
}

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
	const triggers = new Set<string>(registriesOf(map.info?.minecraftVersion).trigger_type);
	const used = new Set<string>();
	for (const adv of map.advancements) {
		let dir = slug(adv.name);
		while (used.has(dir)) dir += '_';
		used.add(dir);
		const walk = (node: Obj, name: string, parent?: string) => {
			const json = file(node, parent, adv.data.background, triggers);
			if (!json) return; // no criteria: the subtree would point at a missing parent
			files[`data/mapcraft-data/advancement/${dir}/${name}.json`] = json;
			for (const c of Array.isArray(node.children) ? node.children : [])
				if (isObj(c)) walk(c, slug(c.id), `mapcraft-data:${dir}/${name}`);
		};
		if (isObj(adv.data.data)) walk(adv.data.data, 'root');
	}
	return { datapack: files };
}
