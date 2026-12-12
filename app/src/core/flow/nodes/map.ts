import { num } from '../types.ts';
import { defineNodes } from './common.ts';

const node = defineNodes('map');

export const mapNodes = [
	node('event', 'map.load', [], { activator: 'none', tag: () => 'load' }),
	node('event', 'map.timer', [{ key: 'seconds', kind: 'int', default: 10 }], { activator: 'none', tag: (w) => `timer/${Math.max(1, num(w, 'seconds'))}` }),
	node('event', 'map.join', [], { activator: 'player', tag: () => 'join' }),
	node('event', 'map.respawn', [], { activator: 'player', tag: () => 'respawn' }),
];
