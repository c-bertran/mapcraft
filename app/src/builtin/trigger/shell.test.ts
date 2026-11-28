import { expect, it } from 'vitest';
import shell from './shell';

it('converts log coordinates to numbers accepted by mapcraft.yaml', () => {
	expect(shell.fn(['trigger', 'Steve', '-1', '2.5', '3', '4', '5', '6']).data?.coordinates).toEqual({ p1: [-1, 2.5, 3], p2: [4, 5, 6] });
});

it('rejects missing and invalid coordinates before changing a map', () => {
	expect(() => shell.fn(['trigger', 'Steve', '1'])).toThrow('Invalid trigger coordinates');
	expect(() => shell.fn(['trigger', 'Steve', '1', '2', 'bad', '4', '5', '6'])).toThrow('Invalid trigger coordinates');
});

it('parses `open <id>` from an overlay label click, for triggers and cutscenes', async () => {
	const cutscene = (await import('../cutscene/shell')).default;
	expect(shell.fn(['trigger', 'Steve', 'open', '12']).data).toEqual({ type: 'open', id: 12 });
	expect(cutscene.fn(['cutscene', 'Steve', 'open', '3']).data).toEqual({ type: 'open', id: 3 });
	expect(() => shell.fn(['trigger', 'Steve', 'open', 'x'])).toThrow('Invalid trigger id');
	expect(() => cutscene.fn(['cutscene', 'Steve', 'open'])).toThrow('Invalid cutscene id');
});
