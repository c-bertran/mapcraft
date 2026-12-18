import { expect, it } from 'vitest';
import shell from './shell';

const run = (...args: string[]) => shell.fn(['npc', 'Steve', ...args]);

it('parses a place command with NBT suffixes', () => {
	expect(run('place', '12.5d', '64.0d', '-3.26d', '90.0f').data).toEqual({ type: 'place', x: 12.5, y: 64, z: -3.3, rx: 90 });
});

it('parses a place command without suffixes', () => {
	expect(run('place', '1', '64', '-2', '-45.5').data).toEqual({ type: 'place', x: 1, y: 64, z: -2, rx: -45.5 });
});

it.each([
	[['place', '1', '2', '3']],
	[['place', '1', '2', 'x', '4']],
	[['place', '1d', '2d', '3d', 'f']],
])('rejects %j', (args) => {
	expect(() => run(...args)).toThrow('Invalid npc position');
});

it('ignores an unknown command', () => {
	expect(run('nope').data).toEqual({ error: 'command not exist' });
});

it('parses an add command', () => {
	expect(run('add', '1', '64', '-2', '0').data).toEqual({ type: 'add', x: 1, y: 64, z: -2, rx: 0 });
});
