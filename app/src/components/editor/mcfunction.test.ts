import { describe, expect, it } from 'vitest';
import { StringStream } from '@codemirror/language';
import { startState, token } from './mcfunction';

function tokens(line: string): [string, string | null][] {
	const state = startState();
	const stream = new StringStream(line, 4, 2);
	const out: [string, string | null][] = [];
	while (!stream.eol()) {
		stream.start = stream.pos;
		const type = token(stream, state);
		if (stream.pos === stream.start) throw new Error('tokenizer did not advance');
		if (type !== null || stream.current().trim()) out.push([stream.current(), type]);
	}
	return out;
}

describe('mcfunction tokenizer', () => {
	it('marks comments', () => {
		expect(tokens('# hello @a')).toEqual([['# hello @a', 'comment']]);
	});

	it('marks macro lines and variables', () => {
		const t = tokens('$say $(x) hi');
		expect(t[0]).toEqual(['$', 'meta']);
		expect(t[1]).toEqual(['say', 'keyword']);
		expect(t).toContainEqual(['$(x)', 'variableName.special']);
	});

	it('marks selector and its arguments', () => {
		const t = tokens('kill @e[type=minecraft:zombie,distance=..5]');
		expect(t[0]).toEqual(['kill', 'keyword']);
		expect(t[1]).toEqual(['@e', 'className']);
		expect(t).toContainEqual(['type', 'propertyName']);
		expect(t).toContainEqual(['minecraft:zombie', 'typeName']);
		expect(t).toContainEqual(['distance', 'propertyName']);
		expect(t).toContainEqual(['5', 'number']);
	});

	it('marks coordinates', () => {
		const t = tokens('tp ~ ~1 ^-2');
		expect(t.slice(1).map((x) => x[1])).toEqual(['number.special', 'number.special', 'number.special']);
	});

	it('marks execute subcommands and the command after run', () => {
		const t = tokens('execute as @a at @s run say hi');
		expect(t.filter((x) => x[1] === 'controlKeyword').map((x) => x[0])).toEqual(['as', 'at', 'run']);
		expect(t[t.length - 2]).toEqual(['say', 'keyword']);
	});

	it('marks SNBT keys, strings and suffixed numbers', () => {
		const t = tokens('give @s stick{Count:1b,n:"a",f:2.5f,l:5L}');
		expect(t).toContainEqual(['Count', 'propertyName']);
		expect(t).toContainEqual(['1b', 'number']);
		expect(t).toContainEqual(['"a"', 'string']);
		expect(t).toContainEqual(['2.5f', 'number']);
		expect(t).toContainEqual(['5L', 'number']);
	});

	it('marks tags', () => {
		expect(tokens('setblock ~ ~ ~ #minecraft:logs')).toContainEqual(['#minecraft:logs', 'typeName']);
	});
});
