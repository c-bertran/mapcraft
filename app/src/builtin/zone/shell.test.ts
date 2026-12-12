import { expect, it } from 'vitest';
import shell from './shell';

const run = (...args: string[]) => shell.fn(['zone', 'Steve', ...args]);
const six = ['1', '2', '3', '4', '5', '6'];
const box = { p1: [1, 2, 3], p2: [4, 5, 6] };

it('creates a zone from 6 log coordinates', () => {
	expect(run('-1', '2', '3', '4', '5', '6').data?.coordinates).toEqual({ p1: [-1, 2, 3], p2: [4, 5, 6] });
	expect(() => run('1')).toThrow('Invalid zone box');
	expect(() => run('1', '2', 'bad', '4', '5', '6')).toThrow('Invalid zone box');
});

it('parses `open <id>` for zones and cutscenes', async () => {
	const cutscene = (await import('../cutscene/shell')).default;
	expect(run('open', '12').data).toEqual({ type: 'open', id: 12 });
	expect(cutscene.fn(['cutscene', 'Steve', 'open', '3']).data).toEqual({ type: 'open', id: 3 });
});

it.each([
	[['set-enabled', '12', 'true'], { type: 'set-enabled', id: 12, enabled: true }],
	[['set-enabled', '3', 'false'], { type: 'set-enabled', id: 3, enabled: false }],
	[['set-box', '4', '0', '-1', '64', '3', '5', '70', '-8'], { type: 'set-box', id: 4, index: 0, coordinates: { p1: [-1, 64, 3], p2: [5, 70, -8] } }],
	[['add-box', '4', ...six], { type: 'add-box', id: 4, coordinates: box }],
	[['delete', '4'], { type: 'delete', id: 4 }],
])('parses %j', (args, data) => {
	expect(run(...args).data).toEqual(data);
});

it.each([
	[['open', 'x'], 'Invalid zone id'],
	[['delete', 'x'], 'Invalid zone id'],
	[['set-enabled', '3', 'maybe'], 'Invalid zone set-enabled'],
	[['set-enabled', 'x', 'true'], 'Invalid zone id'],
	[['set-box', '4', '0', '1', '2', '3'], 'Invalid zone box'],
	[['set-box', '4', 'x', ...six], 'Invalid zone box index'],
	[['add-box', '4', '1', '2'], 'Invalid zone box'],
])('rejects %j', (args, message) => {
	expect(() => run(...args)).toThrow(message);
});
