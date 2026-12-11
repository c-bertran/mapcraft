// Generates app/src/builtin/advancement/triggers/<version>.json: for each supported Minecraft version, the advancement
// triggers (minecraft:trigger dispatcher of SpyglassMC vanilla-mcdoc) and the top-level `conditions` fields of each, with a widget kind.
// Source: https://api.spyglassmc.com/vanilla-mcdoc/symbols, or a local copy: node scripts/gen-adv-triggers.ts [--symbols <path>]
// vanilla-mcdoc is MIT licensed (https://github.com/SpyglassMC/vanilla-mcdoc); the ref used is written in each JSON ("ref").
// Run it at each version bump (after scripts/gen-registries.sh). It throws on an mcdoc type it cannot map, so a new one is noticed.
// mcdoc attributes: #[since=V] keeps a node from V on, #[until=V] drops it from V on (exclusive).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUPPORTED_VERSIONS, registriesOf } from '../app/src/core/versions.ts';

type Attr = { name: string; value?: { kind: string; value?: { value?: string } } };
type Node = { kind: string; attributes?: Attr[]; [k: string]: any };
type Field = { key: string; kind: string; list?: true; required?: true };

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv.indexOf('--symbols');
const symbolsPath = arg > 0 ? process.argv[arg + 1] : null;
const symbols = symbolsPath
	? JSON.parse(readFileSync(symbolsPath, 'utf8'))
	: await (await fetch('https://api.spyglassmc.com/vanilla-mcdoc/symbols')).json();
const mcdoc: Record<string, Node> = symbols.mcdoc;
const triggerDispatch: Record<string, Node> = symbols['mcdoc/dispatcher']['minecraft:trigger'];

// mcdoc reference name -> kind
const REFS: Record<string, string> = {
	AdvancementEntityPredicate: 'entity',
	AdvancementLocationPredicate: 'block_use',
	LocationPredicate: 'location',
	BlockListRef: 'blocks',
	ItemPredicate: 'item',
	PotionsPredicate: 'potion',
	RecipeListRef: 'recipes',
	EntityEffectsPredicate: 'effects',
	DamagePredicate: 'damage',
	DamageSourcePredicate: 'damage_type',
	DistancePredicate: 'distance',
	LootTableListRef: 'loot_tables',
};
// string ids (#[id="..."]) -> kind
const IDS: Record<string, string> = { dimension: 'dimension', recipe: 'recipe' };
// bare structs, by `<trigger>.<key>`
const STRUCTS: Record<string, string> = { 'inventory_changed.slots': 'slots' };

const cmp = (a: string, b: string): number => {
	const x = a.split('.').map(Number), y = b.split('.').map(Number);
	for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
	return 0;
};
const attr = (n: Node, name: string): string | undefined => n.attributes?.find((a) => a.name === name)?.value?.value?.value;
const alive = (n: Node, v: string): boolean => {
	const since = attr(n, 'since'), until = attr(n, 'until');
	return (!since || cmp(v, since) >= 0) && (!until || cmp(v, until) < 0);
};
const lastName = (path: string): string => path.slice(path.lastIndexOf('::') + 2);
const fail = (what: string, n: unknown): never => { throw new Error(`gen-adv-triggers: cannot map ${what}: ${JSON.stringify(n).slice(0, 300)}`); };

/** The `conditions` field of a trigger type: its type node and whether it is required. */
function conditionsOf(n: Node, v: string): { type: Node; optional: boolean } {
	if (n.kind === 'reference') return conditionsOf(mcdoc[n.path] ?? fail('reference', n), v);
	if (n.kind === 'concrete') {
		const tpl = mcdoc[n.child.path];
		if (tpl?.kind !== 'template') return fail('template', n);
		const pair = tpl.child.fields.find((f: Node) => f.key === 'conditions');
		if (!pair || pair.type.path !== tpl.typeParams[0].path) return fail('template', n);
		return { type: n.typeArgs[0], optional: !!pair.optional };
	}
	return fail('trigger type', n);
}

/** Flat pairs of a struct node (spreads and references resolved), for version v. */
function pairsOf(n: Node, v: string): Node[] {
	if (n.kind === 'reference') return pairsOf(mcdoc[n.path] ?? fail('reference', n), v);
	if (n.kind === 'union') {
		const m = n.members.filter((x: Node) => alive(x, v));
		return m.length === 1 ? pairsOf(m[0], v) : fail('struct union', n);
	}
	if (n.kind !== 'struct') return fail('struct', n);
	return n.fields.filter((f: Node) => alive(f, v)).flatMap((f: Node) => f.kind === 'spread' ? pairsOf(f.type, v) : f.kind === 'pair' ? [f] : fail('field', f));
}

function kindOf(trigger: string, key: string, n: Node, v: string): { kind: string; list?: true } {
	const here = `${trigger}.${key}`;
	switch (n.kind) {
		case 'reference': {
			const k = REFS[lastName(n.path)];
			return k ? { kind: k } : fail(here, n);
		}
		case 'concrete': {
			const arg = n.typeArgs?.[0]?.kind;
			if (lastName(n.child.path) === 'MinMaxBounds' && arg === 'int') return { kind: 'int_range' };
			if (lastName(n.child.path) === 'MinMaxBounds' && arg === 'double') return { kind: 'range' };
			return fail(here, n);
		}
		case 'union': {
			const m = n.members.filter((x: Node) => alive(x, v));
			return m.length === 1 ? kindOf(trigger, key, m[0], v) : fail(here, n);
		}
		case 'list': {
			const inner = kindOf(trigger, key, n.item, v);
			return inner.list ? fail(here, n) : { ...inner, list: true };
		}
		case 'dispatcher':
			return n.registry === 'mcdoc:block_states' ? { kind: 'state' } : fail(here, n);
		case 'int':
			return { kind: 'int' };
		case 'string': {
			const k = IDS[attr(n, 'id') ?? ''];
			return k ? { kind: k } : fail(here, n);
		}
		case 'struct':
			return STRUCTS[here] ? { kind: STRUCTS[here] } : fail(here, n);
		default:
			return fail(here, n);
	}
}

for (const v of SUPPORTED_VERSIONS) {
	const triggers: Record<string, Field[]> = {};
	for (const [name, ref] of Object.entries(triggerDispatch)) {
		if (!alive(ref, v)) continue;
		const { type } = conditionsOf(ref, v);
		triggers[name] = pairsOf(type, v).map((p): Field => {
			const f: Field = { key: p.key, ...kindOf(name, p.key, p.type, v) };
			if (!p.optional) f.required = true;
			return f;
		});
	}
	const reg = new Set(registriesOf(v).trigger_type.map((id: string) => id.replace('minecraft:', '')));
	const diff = [...Object.keys(triggers).filter((t) => !reg.has(t)), ...[...reg].filter((t) => !(t in triggers))];
	if (diff.length) throw new Error(`gen-adv-triggers: ${v}: triggers differ from the registry: ${diff.join(', ')}`);
	const lines = Object.entries(triggers).map(([t, fs]) => `\t\t${JSON.stringify(t)}: ${JSON.stringify(fs)}`);
	writeFileSync(join(root, 'app/src/builtin/advancement/triggers', `${v}.json`), `{\n\t"ref": ${JSON.stringify(symbols.ref)},\n\t"triggers": {\n${lines.join(',\n')}\n\t}\n}\n`);
	console.log(`${v}: ${lines.length} triggers`);
}
