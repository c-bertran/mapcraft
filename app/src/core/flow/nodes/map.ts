import type { NodeDef } from '../types.ts';
import { num } from '../types.ts';

export const mapNodes: NodeDef[] = [
	{ type: 'map.load', module: 'map', kind: 'event', activator: 'none', fields: [], tag: () => 'load' },
	{ type: 'map.timer', module: 'map', kind: 'event', activator: 'none', fields: [{ key: 'seconds', kind: 'int', default: 10 }], tag: (w) => `timer/${Math.max(1, num(w, 'seconds'))}` },
	{ type: 'map.join', module: 'map', kind: 'event', activator: 'player', fields: [], tag: () => 'join' },
	// The tick a player who died is alive again, at the respawn point
	{ type: 'map.respawn', module: 'map', kind: 'event', activator: 'player', fields: [], tag: () => 'respawn' },
];
