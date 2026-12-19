import type { Ctx, FieldDef, With } from '../types.ts';
import { ident, num, str } from '../types.ts';
import { OPS, compare, defineNodes, flagHolder, store } from './common.ts';

const node = defineNodes('flow');
const flag: FieldDef = { key: 'flag', kind: 'flag' };
const flowField: FieldDef = { key: 'flow', kind: 'flow' };
const scopeOf = (w: With, ctx: Ctx) => (ctx.map.flags ?? []).find((f) => f.name === str(w, 'flag'))?.scope;
const delta = (op: string, v: number) => v < 0 ? [op === 'add' ? 'remove' : 'add', -v] as const : [op, v] as const;

export const SEQUENCE_MAX = 10;

export const flowNodes = [
	node('event', 'flag.changed', [flag], { activator: 'none', tag: (w) => `flag/${str(w, 'flag')}` }),
	node('event', 'flow.called', [], { activator: 'player' }),
	node('condition', 'flag.test', [flag, { key: 'op', kind: 'select', options: OPS, default: 'eq' }, { key: 'value', kind: 'int', default: 0 }], {
		compile: (w, ctx) => [store(ctx, compare(str(w, 'op'), num(w, 'value'), flagHolder(w, scopeOf(w, ctx))))],
	}),
	node('condition', 'random', [{ key: 'chance', kind: 'int', default: 50 }], {
		compile: (w, ctx) => [
			'execute store result score #r MC_Flow run random value 1..100',
			store(ctx, `if score #r MC_Flow matches ..${num(w, 'chance')}`),
		],
	}),
	node('action', 'flag.set', [flag, { key: 'op', kind: 'select', options: ['set', 'add', 'remove'], default: 'set' }, { key: 'value', kind: 'int', default: 1 }], {
		compile: (w, ctx) => {
			const [op, v] = str(w, 'op') === 'set' ? ['set', num(w, 'value')] as const : delta(str(w, 'op'), num(w, 'value'));
			return [`scoreboard players ${op} ${flagHolder(w, scopeOf(w, ctx))} ${v}`, `function #mapcraft-data:on/flag/${ident(str(w, 'flag'))}`];
		},
	}),
	node('action', 'flow.call', [flowField], { compile: (w) => [`function mapcraft-data:flow/${num(w, 'flow')}/entry`] }),
	node('action', 'flow.set', [flowField, { key: 'enabled', kind: 'bool', default: true }], {
		compile: (w) => [`scoreboard players set #off${num(w, 'flow')} MC_Flow ${w.enabled === true ? 0 : 1}`],
	}),
	node('action', 'control.sequence', [{ key: 'outputs', kind: 'int', default: 2, min: 1, max: SEQUENCE_MAX }], { compile: () => [] }),
	node('action', 'control.wait', [{ key: 'ticks', kind: 'int', default: 20 }], { compile: () => [] }),
];
