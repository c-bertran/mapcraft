import type { NodeDef } from '../types.ts';
import { dec, num, pos, snbt, str } from '../types.ts';
import { asWho } from './common.ts';

const who = { key: 'who', kind: 'who', default: { kind: 'activator' } } as const;
const sound = { key: 'sound', kind: 'sound' } as const;
const call = (fn: string, w: Parameters<typeof str>[0]) => `function mapcraft:sound/${fn} {sound:${snbt(str(w, 'sound'))}}`;

export const soundNodes: NodeDef[] = [
	{ type: 'sound.play', module: 'sound', kind: 'action', fields: [sound, who], compile: (w) => [asWho(w, call('play', w))] },
	{
		type: 'sound.emit', module: 'sound', kind: 'action', fields: [sound, { key: 'pos', kind: 'pos', default: { x: 0, y: 64, z: 0 } }],
		compile: (w) => { const p = pos(w, 'pos'); return [`execute positioned ${dec(p.x)} ${dec(p.y)} ${dec(p.z)} run ${call('emit', w)}`]; },
	},
	{ type: 'sound.say', module: 'sound', kind: 'action', fields: [{ ...sound, options: ['voice'] }, who], compile: (w) => [asWho(w, call('say', w))] },
	{ type: 'sound.stop', module: 'sound', kind: 'action', fields: [who], compile: (w) => [asWho(w, 'function mapcraft:sound/stop_all')] },
	{
		type: 'sound.music', module: 'sound', kind: 'action', fields: [{ key: 'music', kind: 'music' }, { key: 'now', kind: 'bool', default: false }, who],
		compile: (w) => [asWho(w, `function mapcraft:sound/music/${w.now === true ? 'play' : 'queue'} {id:${num(w, 'music')}}`)],
	},
];
