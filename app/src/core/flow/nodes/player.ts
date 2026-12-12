import type { FieldDef } from '../types.ts';
import { dec, flag, ident, num, pos, snbt, str } from '../types.ts';
import { OPS, POS, WHO, asWho, compare, defineNodes, store } from './common.ts';

const node = defineNodes('player');
const mode: FieldDef = { key: 'gamemode', kind: 'gamemode', default: 'survival' };
const WHERE = ['title', 'subtitle', 'actionbar', 'chat'];
const condition = (type: string, fields: FieldDef[], test: (w: Parameters<typeof str>[0]) => string) => node('condition', type, fields, {
	needs: 'player',
	compile: (w, ctx) => [store(ctx, test(w))],
});

export const playerNodes = [
	condition('player.has_tag', [{ key: 'tag', kind: 'text' }], (w) => `if entity @s[tag=${ident(str(w, 'tag'))}]`),
	condition(
		'player.score',
		[{ key: 'objective', kind: 'text' }, { key: 'op', kind: 'select', options: OPS, default: 'ge' }, { key: 'value', kind: 'int', default: 1 }],
		(w) => compare(str(w, 'op'), num(w, 'value'), `@s ${ident(str(w, 'objective'))}`),
	),
	condition(
		'player.holds',
		[{ key: 'item', kind: 'item' }, { key: 'slot', kind: 'select', options: ['mainhand', 'offhand'], default: 'mainhand' }],
		(w) => `if items entity @s weapon.${str(w, 'slot') === 'offhand' ? 'offhand' : 'mainhand'} ${str(w, 'item')}`,
	),
	condition('player.in_gamemode', [mode], (w) => `if entity @s[gamemode=${str(w, 'gamemode')}]`),
	node('action', 'player.tp', [POS, WHO], {
		compile: (w) => {
			const p = pos(w, 'pos');
			return [asWho(w, `tp @s ${dec(p.x)} ${dec(p.y)} ${dec(p.z)}`)];
		},
	}),
	node('action', 'player.text', [{ key: 'where', kind: 'select', options: WHERE, default: 'title' }, { key: 'text', kind: 'text' }, WHO], {
		compile: (w) => {
			const text = `{text:${snbt(str(w, 'text'))}}`;
			const where = WHERE.includes(str(w, 'where')) ? str(w, 'where') : 'title';
			return [asWho(w, where === 'chat' ? `tellraw @s ${text}` : `title @s ${where} ${text}`)];
		},
	}),
	node('action', 'player.give', [{ key: 'item', kind: 'item' }, { key: 'count', kind: 'int', default: 1 }, WHO], {
		compile: (w) => [asWho(w, `give @s ${str(w, 'item')} ${Math.max(1, num(w, 'count'))}`)],
	}),
	node('action', 'player.effect', [{ key: 'effect', kind: 'effect' }, { key: 'seconds', kind: 'int', default: 10 }, { key: 'amplifier', kind: 'int', default: 0 }, WHO], {
		compile: (w) => [asWho(w, `effect give @s ${str(w, 'effect')} ${Math.max(1, num(w, 'seconds'))} ${Math.min(255, Math.max(0, num(w, 'amplifier')))}`)],
	}),
	node('action', 'player.gamemode', [mode, WHO], { compile: (w) => [asWho(w, `gamemode ${str(w, 'gamemode')} @s`)] }),
	node('action', 'player.tag', [{ key: 'tag', kind: 'text' }, { key: 'add', kind: 'bool', default: true }, WHO], {
		compile: (w) => [asWho(w, `tag @s ${flag(w, 'add') ? 'add' : 'remove'} ${ident(str(w, 'tag'))}`)],
	}),
];
