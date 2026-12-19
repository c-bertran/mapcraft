import { describe, expect, it } from 'vitest';
import { StringStream } from '@codemirror/language';
import { startState, token } from './mcfunction';

type Tok = [string, string | null];

function tokens(line: string): Tok[] {
	const state = startState();
	const stream = new StringStream(line, 4, 2);
	const out: Tok[] = [];
	while (!stream.eol()) {
		stream.start = stream.pos;
		const type = token(stream, state);
		if (stream.pos === stream.start) throw new Error('tokenizer did not advance');
		if (type !== null || stream.current().trim()) out.push([stream.current(), type]);
	}
	return out;
}

describe('mcfunction tokenizer', () => {
	// line, tokens that must appear (as [text, type])
	const cases: [string, string, Tok[]][] = [
		['comments', '# hello @a', [['# hello @a', 'comment']]],
		['macro lines and variables', '$say $(x) hi', [['$', 'meta'], ['say', 'keyword'], ['$(x)', 'variableName.special']]],
		[
			'selector and its arguments',
			'kill @e[type=minecraft:zombie,distance=..5]',
			[['kill', 'keyword'], ['@e', 'className'], ['type', 'propertyName'], ['minecraft:zombie', 'typeName'], ['distance', 'propertyName'], ['5', 'number']],
		],
		[
			'SNBT keys, strings and suffixed numbers',
			'give @s stick{Count:1b,n:"a",f:2.5f,l:5L}',
			[['Count', 'propertyName'], ['1b', 'number'], ['"a"', 'string'], ['2.5f', 'number'], ['5L', 'number']],
		],
		['tags', 'setblock ~ ~ ~ #minecraft:logs', [['#minecraft:logs', 'typeName']]],
	];
	it.each(cases)('marks %s', (_name, line, expected) => {
		const t = tokens(line);
		for (const e of expected) expect(t).toContainEqual(e);
	});

	it('marks coordinates', () => {
		expect(tokens('tp ~ ~1 ^-2').slice(1).map((x) => x[1])).toEqual(['number.special', 'number.special', 'number.special']);
	});

	it('marks execute subcommands and the command after run', () => {
		const t = tokens('execute as @a at @s run say hi');
		expect(t.filter((x) => x[1] === 'controlKeyword').map((x) => x[0])).toEqual(['as', 'at', 'run']);
		expect(t[t.length - 2]).toEqual(['say', 'keyword']);
	});
});
