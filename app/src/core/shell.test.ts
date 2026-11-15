import { describe, expect, it } from 'vitest';
import { commandFormat, type shellModel } from '../types';
import { parseLog, rotate, type LogState } from './shell';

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

	it('resets on rotation', () => {
		const s = { offset: 100, rest: 'abc' };
		expect(rotate(s, 100)).toBe(s);
		expect(rotate(s, 10)).toEqual({ offset: 0, rest: '' });
	});
});
