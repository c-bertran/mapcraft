import type { FieldDef, With } from '../types.ts';
import { dec, num, pos, snbt, str } from '../types.ts';
import { POS, WHO, asWho, defineNodes } from './common.ts';

const node = defineNodes('sound');
const sound: FieldDef = { key: 'sound', kind: 'sound' };
const call = (fn: string, w: With) => `function mapcraft:sound/${fn} {sound:${snbt(str(w, 'sound'))}}`;

export const soundNodes = [
	node('action', 'sound.play', [sound, WHO], { compile: (w) => [asWho(w, call('play', w))] }),
	node('action', 'sound.emit', [sound, POS], {
		compile: (w) => {
			const p = pos(w, 'pos');
			return [`execute positioned ${dec(p.x)} ${dec(p.y)} ${dec(p.z)} run ${call('emit', w)}`];
		},
	}),
	node('action', 'sound.say', [{ ...sound, options: ['voice'] }, WHO], { compile: (w) => [asWho(w, call('say', w))] }),
	node('action', 'sound.stop', [WHO], { compile: (w) => [asWho(w, 'function mapcraft:sound/stop_all')] }),
	node('action', 'sound.music', [{ key: 'music', kind: 'music' }, { key: 'now', kind: 'bool', default: false }, WHO], {
		compile: (w) => [asWho(w, `function mapcraft:sound/music/${w.now === true ? 'play' : 'queue'} {id:${num(w, 'music')}}`)],
	}),
];
