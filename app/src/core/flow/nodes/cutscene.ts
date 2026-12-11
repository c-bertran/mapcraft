import type { NodeDef } from '../types.ts';
import { num } from '../types.ts';
import { asWho } from './common.ts';

const cutscene = { key: 'cutscene', kind: 'cutscene' } as const;
const who = { key: 'who', kind: 'who', default: { kind: 'activator' } } as const;

export const cutsceneNodes: NodeDef[] = [
	{ type: 'cutscene.start', module: 'cutscene', kind: 'event', activator: 'player', fields: [cutscene], tag: (w) => `cutscene/${num(w, 'cutscene')}/start` },
	// At the start time of one of the cutscene's events, as each viewer
	{ type: 'cutscene.event', module: 'cutscene', kind: 'event', activator: 'player', fields: [cutscene, { key: 'event', kind: 'cutscene_event' }], tag: (w) => `cutscene/${num(w, 'cutscene')}/event/${num(w, 'event')}` },
	{ type: 'cutscene.end', module: 'cutscene', kind: 'event', activator: 'player', fields: [cutscene], tag: (w) => `cutscene/${num(w, 'cutscene')}/end` },
	{ type: 'cutscene.play', module: 'cutscene', kind: 'action', fields: [cutscene, who], compile: (w) => [asWho(w, `function mapcraft:cutscene/play {id:${num(w, 'cutscene')}}`)] },
	{ type: 'cutscene.stop', module: 'cutscene', kind: 'action', fields: [who], compile: (w) => [asWho(w, 'function mapcraft:cutscene/stop')] },
];
