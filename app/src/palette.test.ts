import { describe, expect, it } from 'vitest';
import { buildEntries, rank, type Entry } from './palette';
import type { MapData } from './core/mapFile';

const editors = ['zone', 'flow', 'cutscene', 'npc', 'sound', 'recipe', 'advancement', 'utility'].map((p) => ({ name: p, path: p, icon: 'x' }));
const t = (k: string) => k;
const map: MapData = {
	version: 2,
	zones: [{ id: 3, name: 'salle_tresor', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }], detect: 'body', enabled: true }],
	cutscenes: [{ id: 2, name: 'intro', description: '', camera: { smooth: false, keys: [] }, end: { mode: 'origin' }, actors: [], events: [], start: {}, during: {}, end_hook: {} }],
	sounds: { settings: { mute_vanilla_music: false }, events: [{ id: 5, path: 'music/theme', kind: 'music', variants: [] }], lists: [], areas: [] },
	recipes: [{ name: 'tresor_key', data: {} }],
	advancements: [{ id: 6, kind: 'detector', name: 'find_tresor', criteria: [{ name: 'when', trigger: 'tick' }], requirements: 'all' }],
	flows: [{ id: 4, name: 'porte', enabled: true, nodes: [], links: [] }],
};
const e = (label: string, alias?: string): Entry => ({ id: label, label, alias, kind: '', icon: '', target: { action: 'x' } });

describe('buildEntries', () => {
	const all = buildEntries({ editors, map, t });
	it('routes elements to their editor', () => {
		const target = (id: string) => all.find((x) => x.id === id)?.target;
		expect(target('zone:3')).toEqual({ path: '/zone', query: { id: '3' } });
		expect(target('sound:5')).toEqual({ path: '/sound', query: { id: '5' } });
		expect(target('flow:4')).toEqual({ path: '/flow', query: { f: '4' } });
		expect(target('recipe:tresor_key')).toEqual({ path: '/recipe', query: { name: 'tresor_key' } });
		expect(target('advancement:6')).toEqual({ path: '/advancement', query: { id: '6' } });
	});
	it('shows the go shortcut and hides undo until wired', () => {
		expect(all.find((x) => x.id === 'editor:zone')?.shortcut).toBe('G Z');
		expect(all.find((x) => x.id === 'editor:flow')?.shortcut).toBe('G F');
		expect(all.some((x) => x.id === 'undo')).toBe(false);
		expect(buildEntries({ editors, t, undo: true }).some((x) => x.id === 'undo')).toBe(true);
	});
	it('works without a map', () => {
		expect(buildEntries({ editors, t }).some((x) => x.id.startsWith('zone:'))).toBe(false);
	});
});

describe('rank', () => {
	it('puts prefix before substring, case-insensitive, stable', () => {
		const r = rank([e('salle_tresor'), e('Tresor_b'), e('x'), e('tresor_a')], 'TRES');
		expect(r.map((x) => x.label)).toEqual(['Tresor_b', 'tresor_a', 'salle_tresor']);
	});
	it('matches the #id alias and filters out the rest', () => {
		const r = rank(buildEntries({ editors, map, t }), '#3');
		expect(r.map((x) => x.id)).toEqual(['zone:3']);
	});
	it('returns everything for an empty query', () => {
		expect(rank([e('a'), e('b')], ' ')).toHaveLength(2);
	});
});
