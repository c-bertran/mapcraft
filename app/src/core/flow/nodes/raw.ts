import type { NodeDef } from '../types.ts';
import { str } from '../types.ts';
import { cmdLines, store } from './common.ts';

export const rawNodes: NodeDef[] = [
	{ type: 'raw.if', module: 'raw', kind: 'condition', fields: [{ key: 'condition', kind: 'command' }], compile: (w, ctx) => [store(ctx, `if ${str(w, 'condition').replace(/\s*\r?\n\s*/g, ' ').trim()}`)] },
	{ type: 'raw.cmd', module: 'raw', kind: 'action', fields: [{ key: 'commands', kind: 'command' }], compile: (w) => cmdLines(str(w, 'commands')) },
	// The file is written by the generator, once (flow/<id>/user/n<node>.mcfunction): the user edits it.
	{ type: 'raw.file', module: 'raw', kind: 'action', fields: [], compile: (_w, ctx) => [`function mapcraft-data:flow/${ctx.flow}/user/n${ctx.node}`] },
];
