import type { NodeDef } from '../types.ts';
import { num } from '../types.ts';
import { asWho } from './common.ts';

const cutscene = { key: 'cutscene', kind: 'cutscene' } as const;
const who = { key: 'who', kind: 'who', default: { kind: 'activator' } } as const;

export const cutsceneNodes: NodeDef[] = [
	{ type: 'cutscene.start', module: 'cutscene', kind: 'event', activator: 'player', fields: [cutscene], tag: (w) => `cutscene/${num(w, 'cutscene')}/start` },
	{ type: 'cutscene.end', module: 'cutscene', kind: 'event', activator: 'player', fields: [cutscene], tag: (w) => `cutscene/${num(w, 'cutscene')}/end` },
	{ type: 'cutscene.play', module: 'cutscene', kind: 'action', fields: [cutscene, who], compile: (w) => [asWho(w, `function mapcraft:cutscene/play {id:${num(w, 'cutscene')}}`)] },
	{ type: 'cutscene.stop', module: 'cutscene', kind: 'action', fields: [who], compile: (w) => [asWho(w, 'function mapcraft:cutscene/stop')] },
];
