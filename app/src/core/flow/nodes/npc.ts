import type { FieldDef } from '../types.ts';
import { dec, num, pos, snbt, str } from '../types.ts';
import { POS, WHO, asWho, defineNodes } from './common.ts';

const node = defineNodes('npc');
const npc: FieldDef = { key: 'npc', kind: 'npc' };
const hide = (value: 0 | 1) => (w: { npc?: unknown }) => [`scoreboard players set #hide${Number(w.npc)} MC_Npc ${value}`];

export const npcNodes = [
	node('event', 'npc.talk', [npc], { activator: 'player', tag: (w) => `npc/${num(w, 'npc')}/talk` }),
	// any end: Close, a choice or line without a next one, or the NPC gone mid-talk; the player is released by then
	node('event', 'npc.end', [npc], { activator: 'player', tag: (w) => `npc/${num(w, 'npc')}/end` }),
	node('action', 'npc.say', [npc, { key: 'text', kind: 'text' }, WHO], {
		compile: (w, ctx) => {
			const name = ctx.map.npcs?.find((n) => n.id === num(w, 'npc'))?.name ?? `NPC ${num(w, 'npc')}`;
			return [asWho(w, `tellraw @s [{text:${snbt(name)},color:"gold",bold:true},{text:" : ",color:"gray"},{text:${snbt(str(w, 'text'))}}]`)];
		},
	}),
	node('action', 'npc.show', [npc], { compile: hide(0) }),
	node('action', 'npc.hide', [npc], { compile: hide(1) }),
	node('action', 'npc.tp', [npc, POS, { key: 'yaw', kind: 'number', default: 0 }], {
		compile: (w) => {
			const p = pos(w, 'pos');
			const [x, y, z, yaw] = [dec(p.x), dec(p.y), dec(p.z), dec(num(w, 'yaw'))];
			return [
				`data modify storage mapcraft:npc p${num(w, 'npc')} set value {x:${x}d,y:${y}d,z:${z}d,rx:${yaw}f}`,
				`tp @e[tag=mapcraft.npc.${num(w, 'npc')}] ${x} ${y} ${z} ${yaw} 0`,
			];
		},
	}),
];
