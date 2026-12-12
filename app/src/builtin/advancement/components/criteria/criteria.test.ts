import { describe, expect, it } from 'vitest';
import type { CondField } from '../../triggers/triggers.ts';
import { addGroup, firstSet, keepConditions, modeOf, nameError, parseRaw, removeFrom, renameIn, setCondition, split, toggleIn, uniqueName, unused, withMode } from './criteria.ts';

const kill: CondField[] = [{ key: 'player', kind: 'entity' }, { key: 'entity', kind: 'entity' }, { key: 'killing_blow', kind: 'damage_type' }];

describe('names', () => {
	it('validates and keeps names unique', () => {
		expect(nameError('Bad', [])).toBe('format');
		expect(nameError('a', ['a'])).toBe('taken');
		expect(nameError('a', ['a'], 'a')).toBeUndefined();
		expect(uniqueName('consume_item', ['consume_item'])).toBe('consume_item_2');
		expect(uniqueName('x', [])).toBe('x');
	});
});

describe('summary and disclosure', () => {
	it('reads the first set field', () => {
		expect(firstSet({ entity: { type: 'minecraft:zombie' } }, kill)).toBe('zombie');
		expect(firstSet({ player: { type: 'x' } }, kill)).toBe('');
	});
	it('opens the first non-player field, folds the rest, lists raw keys', () => {
		const s = split(kill, { killing_blow: { x: 1 }, weird: 1 });
		expect(s.open.map((f) => f.key)).toEqual(['entity', 'killing_blow']);
		expect(s.more).toEqual([]);
		expect(s.player?.key).toBe('player');
		expect(s.raw).toEqual(['weird']);
		expect(split(kill, undefined).more.map((f) => f.key)).toEqual(['killing_blow']);
		expect(split([{ key: 'a', kind: 'int' }, { key: 'b', kind: 'int', required: true }], undefined).open.map((f) => f.key)).toEqual(['b']);
	});
	it('prunes conditions', () => {
		expect(setCondition({ a: 1 }, 'a', undefined)).toBeUndefined();
		expect(setCondition(undefined, 'a', { b: 1 })).toEqual({ a: { b: 1 } });
		expect(keepConditions({ a: {}, b: 1 })).toEqual({ b: 1 });
	});
	it('parses raw text: invalid is an error, never a value', () => {
		expect(parseRaw('{').error).toBe('json');
		expect(parseRaw('[]').error).toBe('object');
		expect(parseRaw('{"a":1}').value).toEqual({ a: 1 });
	});
});

describe('requirements', () => {
	it('switches mode', () => {
		expect(withMode('all', 'custom', ['a', 'b'])).toEqual([['a'], ['b']]);
		expect(withMode('any', 'custom', ['a', 'b'])).toEqual([['a', 'b']]);
		expect(withMode([['a']], 'any', ['a'])).toBe('any');
		expect(modeOf([['a']])).toBe('custom');
	});
	it('renames and removes', () => {
		expect(renameIn([['a', 'b']], 'a', 'c')).toEqual([['c', 'b']]);
		expect(renameIn('all', 'a', 'c')).toBe('all');
		expect(removeFrom([['a'], ['b', 'a']], 'a')).toEqual([['b']]);
		expect(removeFrom([['a']], 'a')).toBe('all');
	});
	it('toggles and adds groups', () => {
		expect(toggleIn([['a']], 0, 'b')).toEqual([['a', 'b']]);
		expect(toggleIn([['a'], ['b']], 0, 'a')).toEqual([['b']]);
		expect(addGroup([['a']], ['a', 'b'])).toEqual([['a'], ['b']]);
		expect(unused([['a']], ['a', 'b'])).toEqual(['b']);
	});
});
