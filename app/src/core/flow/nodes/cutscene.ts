import type { FieldDef, With } from '../types.ts';
import { num } from '../types.ts';
import { WHO, asWho, defineNodes } from './common.ts';

const node = defineNodes('cutscene');
const cutscene: FieldDef = { key: 'cutscene', kind: 'cutscene' };
const event = (name: string, fields: FieldDef[], path: (w: With) => string) => node('event', `cutscene.${name}`, fields, {
	activator: 'player',
	tag: (w) => `cutscene/${num(w, 'cutscene')}/${path(w)}`,
});

export const cutsceneNodes = [
	event('start', [cutscene], () => 'start'),
	event('event', [cutscene, { key: 'event', kind: 'cutscene_event' }], (w) => `event/${num(w, 'event')}`),
	event('end', [cutscene], () => 'end'),
	node('action', 'cutscene.play', [cutscene, WHO], { compile: (w) => [asWho(w, `function mapcraft:cutscene/play {id:${num(w, 'cutscene')}}`)] }),
	node('action', 'cutscene.stop', [WHO], { compile: (w) => [asWho(w, 'function mapcraft:cutscene/stop')] }),
];
