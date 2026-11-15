import { describe, expect, it } from 'vitest';
import { loadMap, MapFileError, parseMap, saveMap, stringifyMap, type MapData } from './mapFile';

const full: MapData = {
	version: 1,
	info: { name: 'My: map #1', minecraftVersion: '26.3' },
	triggers: [{ id: 1, name: 'door', onlyOnce: true, x1: 0, y1: 64, z1: -3, x2: 5, y2: 70, z2: 2 }],
	cutscenes: [{
		id: 1, name: 'intro', tag: 'yes', description: 'multi\nline: "text"', duration: 100, position: 0,
		points: [
			{ x: 0, y: 64, z: 0, rx: 0, ry: 90, duration: 20, transition: 'linear' },
			{ x: 5, y: 66, z: 1, rx: 10, ry: 45, duration: 30, transition: 'ease' },
		],
	}],
	music: [{
		id: 1, name: 'theme', category: 'music', replace: false, subtitle: 'Theme',
		sounds: [{ name: 'mapcraft:theme/a', volume: 0.8, stream: true }],
	}],
	recipes: [{ name: 'r', data: { type: 'crafting_shaped', n: [1, 2] } }],
	advancements: [{ name: 'a', data: { criteria: {} } }],
};

const memFs = () => {
	const files = new Map<string, string>();
	return {
		files,
		readTextFile: async (p: string) => files.get(p) ?? Promise.reject(new Error('ENOENT')),
		writeTextFile: async (p: string, d: string) => void files.set(p, d),
		rename: async (a: string, b: string) => {
			files.set(b, files.get(a)!);
			files.delete(a);
		},
	};
};

describe('mapFile', () => {
	it('round trips through text and through fs without leaving a tmp file', async () => {
		expect(parseMap(stringifyMap(full))).toEqual(full);
		const fs = memFs();
		await saveMap('/m', full, fs);
		expect(await loadMap('/m', fs)).toEqual(full);
		expect([...fs.files.keys()]).toEqual(['/m/mapcraft.yaml']);
	});

	it('loads a minimal file with empty lists', () => {
		expect(parseMap('version: 1\n')).toMatchObject({ version: 1, triggers: [], music: [], recipes: [] });
	});

	it('reports the line of a YAML syntax error', () => {
		const text = 'version: 1\ntriggers:\n  - id: 1\n   name: x\n';
		expect(() => parseMap(text)).toThrow(MapFileError);
		expect(() => parseMap(text)).toThrow(/line 4/);
	});

	it('rejects an unknown version', () => {
		expect(() => parseMap('version: 2\n')).toThrow(/version/);
	});

	it('names the line of a schema error', () => {
		const text = [
			'version: 1', 'triggers:', '  - id: 1', '    name: a', '    onlyOnce: false',
			'    x1: "abc"', '    y1: 0', '    z1: 0', '    x2: 0', '    y2: 0', '    z2: 0',
		].join('\n');
		expect(() => parseMap(text)).toThrow(/line 6/);
	});

	it('rejects unknown top-level keys with their line', () => {
		expect(() => parseMap('version: 1\nfoo: 1\n')).toThrow(/line 2/);
	});
});
