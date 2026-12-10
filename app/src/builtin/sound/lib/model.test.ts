import { describe, expect, it } from 'vitest';
import { parseMap } from '@/app/core/mapFile';
import { deleteSound, drawVariant, groupFiles, normalizeName, problems, renameSound, usedBy } from './model';

const load = () => parseMap(JSON.stringify({
	version: 2,
	zones: [{ id: 7, name: 'Village', boxes: [{ x1: 0, y1: 0, z1: 0, x2: 1, y2: 1, z2: 1 }], detect: 'body', enabled: true }],
	cutscenes: [{ id: 1, name: 'Intro', sounds: [{ id: 1, t: 0, sound: 'mapcraft:music/a' }, { id: 2, t: 0, sound: 'mapcraft:gone' }],
		dialogue: [{ id: 1, t: 0, voice: 'voice/hi', display: 'chat' }] }],
	sounds: {
		settings: { spawn_music: 9 },
		events: [
			{ id: 1, path: 'music/a', kind: 'music', intro: 'music/i', length: 3, variants: [{ file: 'music/a' }] },
			{ id: 2, path: 'music/i', kind: 'music', length: 1, variants: [{ file: 'music/i' }] },
			{ id: 3, path: 'voice/hi', kind: 'voice', speaker: 'Bob', text: 'Hi', length: 2, variants: [{ file: 'voice/hi' }] },
			{ id: 4, path: 'sfx/step', kind: 'sfx', variants: [{ file: 'sfx/step_1' }, { file: 'sfx/step_2', weight: 3 }] },
		],
		lists: [{ id: 9, name: 'Main', tracks: ['music/a', 'music/i'] }],
		areas: [{ id: 1, zone: 7, music: 9 }],
	},
}));

describe('sound model', () => {
	it('normalizes file names and groups numbered files into variants', () => {
		expect(normalizeName('Pas Gravier 01.WAV')).toBe('pas_gravier_01');
		expect(normalizeName('Éboulement!.ogg')).toBe('eboulement');
		expect(groupFiles(['step_02', 'step_01', 'door', 'bell_1', 'theme'])).toEqual([
			{ name: 'step', files: ['step_01', 'step_02'] }, { name: 'door', files: ['door'] }, { name: 'bell_1', files: ['bell_1'] }, { name: 'theme', files: ['theme'] },
		]);
	});

	it('lists who uses a sound', () => {
		const map = load();
		expect(usedBy(map, map.sounds.events[0])).toEqual([
			{ type: 'cutscene', id: 1, name: 'Intro', voice: false }, { type: 'list', id: 9, name: 'Main' }, { type: 'area', id: 1, zone: 'Village' }, { type: 'spawn' },
		]);
		expect(usedBy(map, map.sounds.events[1]).map((u) => u.type)).toEqual(['list', 'intro', 'area', 'spawn']);
		expect(usedBy(map, map.sounds.events[2])).toEqual([{ type: 'cutscene', id: 1, name: 'Intro', voice: true }]);
	});

	it('renames a sound and every reference, and the result still validates', () => {
		const map = load();
		renameSound(map, 'music/i', 'music/intro');
		renameSound(map, 'voice/hi', 'voice/bob/hi');
		expect(map.sounds.events[0].intro).toBe('music/intro');
		expect(map.sounds.lists[0].tracks).toEqual(['music/a', 'music/intro']);
		expect(map.cutscenes[0].dialogue?.[0].voice).toBe('voice/bob/hi');
		expect(() => parseMap(JSON.stringify(map))).not.toThrow();
	});

	it('deletes a sound without leaving the map invalid', () => {
		const map = load();
		deleteSound(map, map.sounds.events[0]);
		deleteSound(map, map.sounds.events[0]); // music/i: the list is now empty and goes
		deleteSound(map, map.sounds.events[0]); // the voice: its line keeps the text
		expect(map.sounds.lists).toEqual([]);
		expect(map.sounds.areas[0].music).toBeUndefined();
		expect(map.sounds.settings.spawn_music).toBeUndefined();
		expect(map.cutscenes[0].dialogue?.[0]).toMatchObject({ speaker: 'Bob', text: 'Hi', duration: 2 });
		expect(() => parseMap(JSON.stringify(map))).not.toThrow();
	});

	it('finds missing, orphan, stereo and broken sounds', () => {
		const files = new Map([['music/a', {}], ['music/i', {}], ['voice/hi', {}], ['sfx/step_1', { channels: 2 }], ['old/theme', {}]]);
		expect(problems(load(), files)).toEqual([
			{ level: 'warn', key: 'stereo', path: 'sfx/step', file: 'sfx/step_1' },
			{ level: 'err', key: 'missing', path: 'sfx/step', file: 'sfx/step_2' },
			{ level: 'err', key: 'broken', path: 'gone', file: 'Intro' },
			{ level: 'warn', key: 'orphan', file: 'old/theme' },
		]);
	});

	it('draws a variant by weight', () => {
		const v = [{ file: 'a' }, { file: 'b', weight: 3 }];
		expect([0, 0.24, 0.25, 0.99].map((r) => drawVariant(v, r))).toEqual([0, 0, 1, 1]);
	});
});
