import type { FieldDef, With } from '../types.ts';
import { flag, num, str } from '../types.ts';
import { WHO, asWho, defineNodes, store } from './common.ts';

const node = defineNodes('advancement');
const advancement: FieldDef = { key: 'advancement', kind: 'advancement' };
const id = (w: With) => `mapcraft-data:${num(w, 'advancement')}`;

export const advancementNodes = [
	node('event', 'advancement.done', [advancement], {
		activator: 'player',
		tag: (w) => `advancement/${num(w, 'advancement')}/done`,
	}),
	node('condition', 'advancement.has', [advancement, { key: 'criterion', kind: 'criterion', default: '' }], {
		needs: 'player',
		compile: (w, ctx) => {
			const criterion = str(w, 'criterion');
			return [store(ctx, `if entity @s[advancements={${id(w)}=${criterion ? `{${criterion}=true}` : 'true'}}]`)];
		},
	}),
	node('action', 'advancement.set', [
		advancement,
		{ key: 'grant', kind: 'bool', default: true },
		{ key: 'scope', kind: 'select', options: ['only', 'from', 'until', 'through'], default: 'only' },
		WHO,
	], {
		compile: (w) => [asWho(w, `advancement ${flag(w, 'grant') ? 'grant' : 'revoke'} @s ${str(w, 'scope')} ${id(w)}`)],
	}),
];
