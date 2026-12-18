import type { MapData } from './core/mapFile';

export type Target = { path: string, query?: Record<string, string> } | { action: string };

export interface Entry {
	id: string
	label: string
	kind: string
	icon: string
	shortcut?: string
	alias?: string
	target: Target
}

interface Editor {
	name: string;
	path: string;
	icon: string;
}

export const GO_KEYS: Record<string, string> = {
	z: 'zone',
	f: 'flow',
	c: 'cutscene',
	n: 'npc',
	s: 'sound',
	r: 'recipe',
	p: 'advancement',
	u: 'utility',
	',': 'options',
};
const keyOf = (path: string) => Object.entries(GO_KEYS).find(([, p]) => p === path)?.[0];

interface BuildOptions {
	editors: Editor[];
	map?: MapData;
	t: (key: string) => string;
	undo?: boolean;
}

export function buildEntries({ editors, map, t, undo = false }: BuildOptions): Entry[] {
	const out: Entry[] = [];
	const icon = (path: string) => editors.find((e) => e.path === path)?.icon ?? 'circle';
	const editorLabel = (path: string) => t(`builtin.${path}.menu.name`);
	const kind = (path: string) => t(`components.palette.kind.${path}`);
	const action = (id: string, label: string, icon: string, target: Target, shortcut?: string): Entry => ({
		id,
		label,
		kind: kind('action'),
		icon,
		shortcut,
		target,
	});

	for (const e of editors) {
		const k = keyOf(e.path);
		out.push({
			id: `editor:${e.path}`,
			label: editorLabel(e.path),
			kind: kind('editor'),
			icon: e.icon,
			shortcut: k && `G ${k.toUpperCase()}`,
			target: { path: `/${e.path}` },
		});
	}
	if (map) {
		const els: [string, { id?: number; name: string }[], 'id' | 'name'][] = [
			['zone', map.zones, 'id'],
			['cutscene', map.cutscenes, 'id'],
			['npc', map.npcs ?? [], 'id'],
			['sound', map.sounds.events.map((e) => ({ id: e.id, name: e.path })), 'id'],
			['recipe', map.recipes, 'name'],
			['advancement', map.advancements, 'id'],
			['flow', map.flows ?? [], 'id'],
		];
		for (const [path, list, by] of els) {
			for (const el of list) {
				out.push({
					id: `${path}:${el.id ?? el.name}`,
					label: el.name,
					kind: kind(path),
					icon: icon(path),
					alias: el.id === undefined ? undefined : `#${el.id}`,
					target: { path: `/${path}`, query: { [path === 'flow' ? 'f' : by]: String(by === 'id' ? el.id : el.name) } },
				});
			}
		}
	}
	for (const e of editors) {
		if (e.path === 'utility') continue;
		const label = `${t('components.palette.create')} ${editorLabel(e.path).toLowerCase()}`;
		out.push(action(`create:${e.path}`, label, 'add_circle', { path: `/${e.path}`, query: { create: '1' } }));
	}
	if (undo) out.push(action('undo', t('components.palette.undo'), 'undo', { action: 'undo' }, 'Ctrl Z'));
	out.push(action('settings', t('components.palette.settings'), 'settings', { path: '/options' }, 'G ,'));
	return out;
}

export function rank(entries: Entry[], query: string): Entry[] {
	const q = query.trim().toLowerCase();
	if (!q) return entries;
	const tier = (e: Entry) => {
		const s = [e.label, e.alias].flatMap((v) => (v ? [v.toLowerCase()] : []));
		if (s.some((v) => v.startsWith(q))) return 0;
		return s.some((v) => v.includes(q)) ? 1 : 2;
	};
	return entries
		.map((e) => [tier(e), e] as const)
		.filter(([n]) => n < 2)
		.sort((a, b) => a[0] - b[0])
		.map(([, e]) => e);
}
