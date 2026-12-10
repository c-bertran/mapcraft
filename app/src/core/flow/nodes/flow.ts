import type { Ctx, NodeDef, With } from '../types.ts';
import { ident, num, str } from '../types.ts';
import { OPS, compare, flagHolder, store } from './common.ts';

const flagField = { key: 'flag', kind: 'flag' } as const;
const scopeOf = (w: With, ctx: Ctx) => (ctx.map.flags ?? []).find((f) => f.name === str(w, 'flag'))?.scope;
const delta = (op: string, v: number) => v < 0 ? [op === 'add' ? 'remove' : 'add', -v] as const : [op, v] as const;

export const flowNodes: NodeDef[] = [
	// A map flag runs the flow as the server; a player flag as that player (see activatorOf).
	{ type: 'flag.changed', module: 'flow', kind: 'event', activator: 'none', fields: [flagField], tag: (w) => `flag/${str(w, 'flag')}` },
	{ type: 'flow.called', module: 'flow', kind: 'event', activator: 'player', fields: [] },
	{
		type: 'flag.test', module: 'flow', kind: 'condition', fields: [flagField, { key: 'op', kind: 'select', options: OPS, default: 'eq' }, { key: 'value', kind: 'int', default: 0 }],
		compile: (w, ctx) => [store(ctx, compare(str(w, 'op'), num(w, 'value'), flagHolder(w, scopeOf(w, ctx))))],
	},
	{
		type: 'random', module: 'flow', kind: 'condition', fields: [{ key: 'chance', kind: 'int', default: 50 }],
		compile: (w, ctx) => ['execute store result score #r MC_Flow run random value 1..100', store(ctx, `if score #r MC_Flow matches ..${num(w, 'chance')}`)],
	},
	{
		type: 'flag.set', module: 'flow', kind: 'action', fields: [flagField, { key: 'op', kind: 'select', options: ['set', 'add', 'remove'], default: 'set' }, { key: 'value', kind: 'int', default: 1 }],
		compile: (w, ctx) => {
			const [op, v] = str(w, 'op') === 'set' ? ['set', num(w, 'value')] as const : delta(str(w, 'op'), num(w, 'value'));
			return [`scoreboard players ${op} ${flagHolder(w, scopeOf(w, ctx))} ${v}`, `function #mapcraft-data:on/flag/${ident(str(w, 'flag'))}`];
		},
	},
	{ type: 'flow.call', module: 'flow', kind: 'action', fields: [{ key: 'flow', kind: 'flow' }], compile: (w) => [`function mapcraft-data:flow/${num(w, 'flow')}/entry`] },
	{ type: 'flow.set', module: 'flow', kind: 'action', fields: [{ key: 'flow', kind: 'flow' }, { key: 'enabled', kind: 'bool', default: true }], compile: (w) => [`scoreboard players set #off${num(w, 'flow')} MC_Flow ${w.enabled === true ? 0 : 1}`] },
	// The wait itself is compiled by gen/flow.ts: the rest of the flow moves into the resume function.
	{ type: 'control.wait', module: 'flow', kind: 'action', fields: [{ key: 'ticks', kind: 'int', default: 20 }], compile: () => [] },
];
