import type { MapData } from './core/mapFile';

export type Target = { path: string, query?: Record<string, string> } | { action: string };

export interface Entry {
	id: string
	label: string
	kind: string // already translated, shown on the right
	icon: string
	shortcut?: string
	alias?: string // second string to match, e.g. `#12`
	target: Target
}

export interface Editor { name: string, path: string, icon: string }

// `G` then the key goes to the editor with that path (`,` is the settings page).
export const GO_KEYS: Record<string, string> = { z: 'zone', f: 'flow', c: 'cutscene', s: 'sound', r: 'recipe', p: 'advancement', u: 'utility', ',': 'options' };
const keyOf = (path: string) => Object.entries(GO_KEYS).find(([, p]) => p === path)?.[0];

export interface BuildOptions {
	editors: Editor[]
	map?: MapData
	// translate a key; callers pass `t` from vue-i18n (with capitalisation where wanted)
	t: (key: string) => string
	undo?: boolean // hidden until the app-level undo exists (T7.5)
}

export function buildEntries({ editors, map, t, undo = false }: BuildOptions): Entry[] {
	const out: Entry[] = [];
	const icon = (path: string) => editors.find((e) => e.path === path)?.icon ?? 'circle';
	const editorLabel = (path: string) => t(`builtin.${path}.menu.name`);
	const kind = (path: string) => t(`components.palette.kind.${path}`);

	for (const e of editors) {
		const k = keyOf(e.path);
		out.push({ id: `editor:${e.path}`, label: editorLabel(e.path), kind: t('components.palette.kind.editor'), icon: e.icon, shortcut: k && `G ${k.toUpperCase()}`, target: { path: `/${e.path}` } });
	}
	if (map) {
		const els: [string, { id?: number, name: string }[], 'id' | 'name'][] = [
			['zone', map.zones, 'id'], ['cutscene', map.cutscenes, 'id'], ['sound', map.sounds.events.map((e) => ({ id: e.id, name: e.path })), 'id'],
			['recipe', map.recipes, 'name'], ['advancement', map.advancements, 'name'], ['flow', map.flows ?? [], 'id'],
		];
		for (const [path, list, by] of els) {
			for (const el of list)
				out.push({
					id: `${path}:${el.id ?? el.name}`, label: el.name, kind: kind(path), icon: icon(path),
					alias: el.id === undefined ? undefined : `#${el.id}`,
					target: { path: `/${path}`, query: { [path === 'flow' ? 'f' : by]: String(by === 'id' ? el.id : el.name) } }, // a flow is opened by ?f=
				});
		}
	}
	for (const e of editors) {
		if (e.path === 'utility') continue; // nothing to create there
		out.push({ id: `create:${e.path}`, label: `${t('components.palette.create')} ${editorLabel(e.path).toLowerCase()}`, kind: t('components.palette.kind.action'), icon: 'add_circle', target: { path: `/${e.path}`, query: { create: '1' } } });
	}
	if (undo) out.push({ id: 'undo', label: t('components.palette.undo'), kind: t('components.palette.kind.action'), icon: 'undo', shortcut: 'Ctrl Z', target: { action: 'undo' } });
	out.push({ id: 'settings', label: t('components.palette.settings'), kind: t('components.palette.kind.action'), icon: 'settings', shortcut: 'G ,', target: { path: '/options' } });
	return out;
}

// Prefix matches first, then substring matches; the input order is kept inside each tier.
export function rank(entries: Entry[], query: string): Entry[] {
	const q = query.trim().toLowerCase();
	if (!q) return entries;
	const tier = (e: Entry) => {
		const s = [e.label, e.alias].flatMap((v) => v ? [v.toLowerCase()] : []);
		if (s.some((v) => v.startsWith(q))) return 0;
		return s.some((v) => v.includes(q)) ? 1 : 2;
	};
	return entries.map((e) => [tier(e), e] as const).filter(([n]) => n < 2).sort((a, b) => a[0] - b[0]).map(([, e]) => e);
}
