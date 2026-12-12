import { type Ctx, type FieldDef, type Module, type NodeDef, type With, str, runAs, whoOf } from '../types.ts';

export const OPS = ['eq', 'ne', 'lt', 'le', 'gt', 'ge'];

const RANGE: Record<string, (v: number) => string> = {
	eq: (v) => `${v}`,
	ne: (v) => `${v}`,
	lt: (v) => `..${v - 1}`,
	le: (v) => `..${v}`,
	gt: (v) => `${v + 1}..`,
	ge: (v) => `${v}..`,
};

export const WHO: FieldDef = { key: 'who', kind: 'who', default: { kind: 'activator' } };
export const POS: FieldDef = { key: 'pos', kind: 'pos', default: { x: 0, y: 64, z: 0 } };

export const compare = (op: string, value: number, subject: string): string => `${op === 'ne' ? 'unless' : 'if'} score ${subject} matches ${RANGE[op](value)}`;
export const store = (ctx: Ctx, test: string): string => `execute store success score ${ctx.result} ${test}`;
export const asWho = (w: With, cmd: string): string => runAs(whoOf(w), cmd);
export const cmdLines = (text: string): string[] => text.split(/\r?\n/).map((l) => l.trim().replace(/^\//, '')).filter(Boolean);
export const flagHolder = (w: With, scope: string | undefined): string => scope === 'player' ? `@s mcf.${str(w, 'flag')}` : `#${str(w, 'flag')} MC_Flag`;

export const defineNodes = (module: Module) => (kind: NodeDef['kind'], type: string, fields: FieldDef[], rest: Partial<NodeDef> = {}): NodeDef => ({
	type,
	module,
	kind,
	fields,
	...rest,
});
