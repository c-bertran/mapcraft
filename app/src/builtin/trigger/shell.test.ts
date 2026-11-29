import { expect, it } from 'vitest';
import shell from './shell';

it('converts log coordinates to numbers accepted by mapcraft.yaml', () => {
	expect(shell.fn(['trigger', 'Steve', '-1', '2.5', '3', '4', '5', '6']).data?.coordinates).toEqual({ p1: [-1, 2.5, 3], p2: [4, 5, 6] });
});

it('rejects missing and invalid coordinates before changing a map', () => {
	expect(() => shell.fn(['trigger', 'Steve', '1'])).toThrow('Invalid trigger coordinates');
	expect(() => shell.fn(['trigger', 'Steve', '1', '2', 'bad', '4', '5', '6'])).toThrow('Invalid trigger coordinates');
});

it('parses `set-once <id> <true|false>` from the in-game dialog', () => {
	expect(shell.fn(['trigger', 'Steve', 'set-once', '12', 'true']).data).toEqual({ type: 'set-once', id: 12, onlyOnce: true });
	expect(shell.fn(['trigger', 'Steve', 'set-once', '3', 'false']).data).toEqual({ type: 'set-once', id: 3, onlyOnce: false });
	expect(() => shell.fn(['trigger', 'Steve', 'set-once', '3', 'maybe'])).toThrow('Invalid trigger set-once');
	expect(() => shell.fn(['trigger', 'Steve', 'set-once', 'x', 'true'])).toThrow('Invalid trigger set-once');
});

it('parses `open <id>` from an overlay label click, for triggers and cutscenes', async () => {
	const cutscene = (await import('../cutscene/shell')).default;
	expect(shell.fn(['trigger', 'Steve', 'open', '12']).data).toEqual({ type: 'open', id: 12 });
	expect(cutscene.fn(['cutscene', 'Steve', 'open', '3']).data).toEqual({ type: 'open', id: 3 });
	expect(() => shell.fn(['trigger', 'Steve', 'open', 'x'])).toThrow('Invalid trigger id');
	expect(() => cutscene.fn(['cutscene', 'Steve', 'open'])).toThrow('Invalid cutscene id');
});

it('parses `set-zone <id> <x1 y1 z1 x2 y2 z2>` from an in-game zone edit', () => {
	expect(shell.fn(['trigger', 'Steve', 'set-zone', '4', '-1', '64', '3', '5', '70', '-8']).data).toEqual({ type: 'set-zone', id: 4, coordinates: { p1: [-1, 64, 3], p2: [5, 70, -8] } });
	expect(() => shell.fn(['trigger', 'Steve', 'set-zone', '4', '1', '2', '3'])).toThrow('Invalid trigger set-zone');
	expect(() => shell.fn(['trigger', 'Steve', 'set-zone', 'x', '1', '2', '3', '4', '5', '6'])).toThrow('Invalid trigger set-zone');
});

it('parses `delete <id>` from the in-game confirmation', () => {
	expect(shell.fn(['trigger', 'Steve', 'delete', '4', 'sync:9']).data).toEqual({ type: 'delete', id: 4 });
	expect(() => shell.fn(['trigger', 'Steve', 'delete', 'x'])).toThrow('Invalid trigger id');
});
