import { str } from '../types.ts';
import { cmdLines, defineNodes, store } from './common.ts';

const node = defineNodes('raw');

export const rawNodes = [
	node('condition', 'raw.if', [{ key: 'condition', kind: 'command' }], {
		compile: (w, ctx) => [store(ctx, `if ${str(w, 'condition').replace(/\s*\r?\n\s*/g, ' ').trim()}`)],
	}),
	node('action', 'raw.cmd', [{ key: 'commands', kind: 'command' }], { compile: (w) => cmdLines(str(w, 'commands')) }),
	node('action', 'raw.file', [], { compile: (_w, ctx) => [`function mapcraft-data:flow/${ctx.flow}/user/n${ctx.node}`] }),
];
