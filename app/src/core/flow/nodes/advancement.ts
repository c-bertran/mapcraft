import type { NodeDef } from '../types.ts';
import { flag, num, str } from '../types.ts';
import { asWho, store } from './common.ts';

const advancement = { key: 'advancement', kind: 'advancement' } as const;
const id = (w: Parameters<typeof num>[0]) => `mapcraft-data:${num(w, 'advancement')}`;

export const advancementNodes: NodeDef[] = [
	{ type: 'advancement.done', module: 'advancement', kind: 'event', activator: 'player', fields: [advancement], tag: (w) => `advancement/${num(w, 'advancement')}/done` },
	// criterion '' = the whole advancement
	{
		type: 'advancement.has', module: 'advancement', kind: 'condition', needs: 'player', fields: [advancement, { key: 'criterion', kind: 'criterion', default: '' }],
		compile: (w, ctx) => [store(ctx, `if entity @s[advancements={${id(w)}=${str(w, 'criterion') ? `{${str(w, 'criterion')}=true}` : 'true'}}]`)],
	},
	{
		type: 'advancement.set', module: 'advancement', kind: 'action',
		fields: [advancement, { key: 'grant', kind: 'bool', default: true }, { key: 'scope', kind: 'select', options: ['only', 'from', 'until', 'through'], default: 'only' }, { key: 'who', kind: 'who', default: { kind: 'activator' } }],
		compile: (w) => [asWho(w, `advancement ${flag(w, 'grant') ? 'grant' : 'revoke'} @s ${str(w, 'scope')} ${id(w)}`)],
	},
];
