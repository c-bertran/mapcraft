import type { NodeDef } from '../types.ts';
import { dec, flag, ident, num, pos, snbt, str } from '../types.ts';
import { OPS, asWho, compare, store } from './common.ts';

const who = { key: 'who', kind: 'who', default: { kind: 'activator' } } as const;
const mode = { key: 'gamemode', kind: 'gamemode', default: 'survival' } as const;
const WHERE = ['title', 'subtitle', 'actionbar', 'chat'];

export const playerNodes: NodeDef[] = [
	{ type: 'player.has_tag', module: 'player', kind: 'condition', needs: 'player', fields: [{ key: 'tag', kind: 'text' }], compile: (w, ctx) => [store(ctx, `if entity @s[tag=${ident(str(w, 'tag'))}]`)] },
	{
		type: 'player.score', module: 'player', kind: 'condition', needs: 'player', fields: [{ key: 'objective', kind: 'text' }, { key: 'op', kind: 'select', options: OPS, default: 'ge' }, { key: 'value', kind: 'int', default: 1 }],
		compile: (w, ctx) => [store(ctx, compare(str(w, 'op'), num(w, 'value'), `@s ${ident(str(w, 'objective'))}`))],
	},
	{
		type: 'player.holds', module: 'player', kind: 'condition', needs: 'player', fields: [{ key: 'item', kind: 'item' }, { key: 'slot', kind: 'select', options: ['mainhand', 'offhand'], default: 'mainhand' }],
		compile: (w, ctx) => [store(ctx, `if items entity @s weapon.${str(w, 'slot') === 'offhand' ? 'offhand' : 'mainhand'} ${str(w, 'item')}`)],
	},
	{ type: 'player.in_gamemode', module: 'player', kind: 'condition', needs: 'player', fields: [mode], compile: (w, ctx) => [store(ctx, `if entity @s[gamemode=${str(w, 'gamemode')}]`)] },
	{ type: 'player.tp', module: 'player', kind: 'action', fields: [{ key: 'pos', kind: 'pos', default: { x: 0, y: 64, z: 0 } }, who], compile: (w) => { const p = pos(w, 'pos'); return [asWho(w, `tp @s ${dec(p.x)} ${dec(p.y)} ${dec(p.z)}`)]; } },
	{
		type: 'player.text', module: 'player', kind: 'action', fields: [{ key: 'where', kind: 'select', options: WHERE, default: 'title' }, { key: 'text', kind: 'text' }, who],
		compile: (w) => {
			const text = `{text:${snbt(str(w, 'text'))}}`;
			const where = WHERE.includes(str(w, 'where')) ? str(w, 'where') : 'title';
			return [asWho(w, where === 'chat' ? `tellraw @s ${text}` : `title @s ${where} ${text}`)];
		},
	},
	{ type: 'player.give', module: 'player', kind: 'action', fields: [{ key: 'item', kind: 'item' }, { key: 'count', kind: 'int', default: 1 }, who], compile: (w) => [asWho(w, `give @s ${str(w, 'item')} ${Math.max(1, num(w, 'count'))}`)] },
	{
		type: 'player.effect', module: 'player', kind: 'action', fields: [{ key: 'effect', kind: 'effect' }, { key: 'seconds', kind: 'int', default: 10 }, { key: 'amplifier', kind: 'int', default: 0 }, who],
		compile: (w) => [asWho(w, `effect give @s ${str(w, 'effect')} ${Math.max(1, num(w, 'seconds'))} ${Math.min(255, Math.max(0, num(w, 'amplifier')))}`)],
	},
	{ type: 'player.gamemode', module: 'player', kind: 'action', fields: [mode, who], compile: (w) => [asWho(w, `gamemode ${str(w, 'gamemode')} @s`)] },
	{ type: 'player.tag', module: 'player', kind: 'action', fields: [{ key: 'tag', kind: 'text' }, { key: 'add', kind: 'bool', default: true }, who], compile: (w) => [asWho(w, `tag @s ${flag(w, 'add') ? 'add' : 'remove'} ${ident(str(w, 'tag'))}`)] },
];
