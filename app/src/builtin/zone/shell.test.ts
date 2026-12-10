import { expect, it } from 'vitest';
import shell from './shell';

// Lines as the datapack tellraws write them (after `/mapcraft zone <player> `).
it('creates a zone from 6 log coordinates', () => {
	expect(shell.fn(['zone', 'Steve', '-1', '2', '3', '4', '5', '6', 'sync:3']).data?.coordinates).toEqual({ p1: [-1, 2, 3], p2: [4, 5, 6] });
	expect(() => shell.fn(['zone', 'Steve', '1'])).toThrow('Invalid zone box');
	expect(() => shell.fn(['zone', 'Steve', '1', '2', 'bad', '4', '5', '6'])).toThrow('Invalid zone box');
});

it('parses `open <id>` from an overlay label click, for zones and cutscenes', async () => {
	const cutscene = (await import('../cutscene/shell')).default;
	expect(shell.fn(['zone', 'Steve', 'open', '12']).data).toEqual({ type: 'open', id: 12 });
	expect(cutscene.fn(['cutscene', 'Steve', 'open', '3']).data).toEqual({ type: 'open', id: 3 });
	expect(() => shell.fn(['zone', 'Steve', 'open', 'x'])).toThrow('Invalid zone id');
});

it('parses `set-enabled <id> <true|false>`', () => {
	expect(shell.fn(['zone', 'Steve', 'set-enabled', '12', 'true', 'sync:1']).data).toEqual({ type: 'set-enabled', id: 12, enabled: true });
	expect(shell.fn(['zone', 'Steve', 'set-enabled', '3', 'false']).data).toEqual({ type: 'set-enabled', id: 3, enabled: false });
	expect(() => shell.fn(['zone', 'Steve', 'set-enabled', '3', 'maybe'])).toThrow('Invalid zone set-enabled');
	expect(() => shell.fn(['zone', 'Steve', 'set-enabled', 'x', 'true'])).toThrow('Invalid zone id');
});

it('parses `set-box <id> <index> <x1 y1 z1 x2 y2 z2>` (index from 0)', () => {
	expect(shell.fn(['zone', 'Steve', 'set-box', '4', '0', '-1', '64', '3', '5', '70', '-8', 'sync:2']).data).toEqual({ type: 'set-box', id: 4, index: 0, coordinates: { p1: [-1, 64, 3], p2: [5, 70, -8] } });
	expect(() => shell.fn(['zone', 'Steve', 'set-box', '4', '0', '1', '2', '3'])).toThrow('Invalid zone box');
	expect(() => shell.fn(['zone', 'Steve', 'set-box', '4', 'x', '1', '2', '3', '4', '5', '6'])).toThrow('Invalid zone box index');
});

it('parses `add-box <id> <x1 y1 z1 x2 y2 z2>`', () => {
	expect(shell.fn(['zone', 'Steve', 'add-box', '4', '1', '2', '3', '4', '5', '6', 'sync:2']).data).toEqual({ type: 'add-box', id: 4, coordinates: { p1: [1, 2, 3], p2: [4, 5, 6] } });
	expect(() => shell.fn(['zone', 'Steve', 'add-box', '4', '1', '2'])).toThrow('Invalid zone box');
});

it('parses `delete <id>` from the in-game confirmation', () => {
	expect(shell.fn(['zone', 'Steve', 'delete', '4', 'sync:9']).data).toEqual({ type: 'delete', id: 4 });
	expect(() => shell.fn(['zone', 'Steve', 'delete', 'x'])).toThrow('Invalid zone id');
});
