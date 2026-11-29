import { describe, expect, it } from 'vitest';
import { commandFormat, type shellModel } from '../types';
import { parseLog, parseReload, parseSync, rotate, type LogState } from './shell';

const commands: shellModel[] = [
	{ plugin: 'Trigger', name: 'Trigger', fn: (a) => commandFormat(a, { x: a[2] }) }
];
const start: LogState = { offset: 0, rest: '' };
const line = '[12:00:00] [Server thread/INFO]: [Steve: /mapcraft trigger Steve 12';

describe('shell log parser', () => {
	it('parses a v1 line', () => {
		const r = parseLog(start, line + '\n', line.length + 1, commands);
		expect(r.commands).toEqual([{ plugin: 'Trigger', ret: { command: 'trigger', player: 'Steve', notification: true, data: { x: '12' } } }]);
		expect(r.state).toEqual({ offset: line.length + 1, rest: '' });
	});

	it('keeps a partial line until it is complete', () => {
		const a = parseLog(start, line.slice(0, 40), 40, commands);
		expect(a.commands).toEqual([]);
		expect(a.state.rest).toBe(line.slice(0, 40));
		const b = parseLog(a.state, line.slice(40) + '\n', line.length - 40 + 1, commands);
		expect(b.commands).toHaveLength(1);
		expect(b.state).toEqual({ offset: line.length + 1, rest: '' });
	});

	it('handles CRLF', () => {
		expect(parseLog(start, `${line}\r\n${line}\r\n`, 0, commands).commands).toHaveLength(2);
	});

	it('ignores unrelated, unknown and garbage lines without throwing', () => {
		const text = ['hello', '/mapcraft', '/mapcraft nope Steve', '/mapcraft \u0000 ￿', ''].join('\n');
		expect(parseLog(start, text + '\n', 0, commands).commands).toEqual([]);
		const bad: shellModel[] = [{ plugin: 'X', name: 'boom', fn: () => { throw new Error('x'); } }];
		expect(parseLog(start, '/mapcraft boom Steve\n', 0, bad).commands).toEqual([]);
	});

	it('parses the 26.3 client chat lines the datapack tellraws produce', async () => {
		const trigger = (await import('../builtin/trigger/shell')).default;
		const cutscene = (await import('../builtin/cutscene/shell')).default;
		const real: shellModel[] = [{ ...trigger, plugin: 'Trigger' }, { ...cutscene, plugin: 'Cutscene' }];
		// Format from the client's ChatComponent: "[{}] [CHAT] {}"
		const text = [
			'[19:47:12] [Render thread/INFO]: [System] [CHAT] /mapcraft trigger Steve 1 -60 2 10 -50 20',
			'[19:47:13] [Render thread/INFO]: [System] [CHAT] /mapcraft cutscene Steve add-point 12.53d -59.0d 7.5d 90.0f 12.25f'
		].join('\n') + '\n';
		const [t, c] = parseLog(start, text, 0, real).commands;
		expect(t).toEqual({ plugin: 'Trigger', ret: { command: 'trigger', player: 'Steve', notification: true, data: { coordinates: { p1: [1, -60, 2], p2: [10, -50, 20] } } } });
		expect(c.ret.data).toEqual({ type: 'add-point', coordinates: { point: [12.5, -59, 7.5], rotation: [90, 12.3] } });
	});

	it('parses the editor reloaded line and rejects malformed ones', () => {
		const l = '[19:47:12] [Render thread/INFO]: [System] [CHAT] /mapcraft editor Steve reloaded 3';
		expect(parseReload(l)).toEqual({ player: 'Steve', generation: 3 });
		expect(parseLog(start, l + '\n', 0, commands).reloads).toEqual([{ player: 'Steve', generation: 3 }]);
		for (const bad of ['/mapcraft editor Steve reloaded', '/mapcraft editor Steve reloaded x', '/mapcraft editor reloaded 3', '/mapcraft editor Steve loaded 3', 'hello'])
			expect(parseReload(bad)).toBeNull();
	});

	it('reads the sync number ending an in-game edit line, which the command parsers ignore', async () => {
		const trigger = (await import('../builtin/trigger/shell')).default;
		const real: shellModel[] = [{ ...trigger, plugin: 'Trigger' }];
		const l = '[19:47:12] [Render thread/INFO]: [System] [CHAT] /mapcraft trigger Steve set-zone 4 1 2 3 4 5 6 sync:12';
		expect(parseSync(l)).toEqual({ player: 'Steve', n: 12 });
		const p = parseLog(start, l + '\n', 0, real);
		expect(p.syncs).toEqual([{ player: 'Steve', n: 12 }]);
		expect(p.commands[0].ret.data).toEqual({ type: 'set-zone', id: 4, coordinates: { p1: [1, 2, 3], p2: [4, 5, 6] } });
		for (const bad of ['/mapcraft trigger Steve open 3', '/mapcraft trigger Steve set-once 3 true sync:x', 'sync:3'])
			expect(parseSync(bad)).toBeNull();
	});

	it('resets on rotation', () => {
		const s = { offset: 100, rest: 'abc' };
		expect(rotate(s, 100)).toBe(s);
		expect(rotate(s, 10)).toEqual({ offset: 0, rest: '' });
	});
});
