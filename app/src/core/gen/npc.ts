import type { MapData } from '../mapFile.ts';
import { compare, flagHolder } from '../flow/nodes/common.ts';
import { dec, snbt } from '../flow/types.ts';

type Npc = NonNullable<MapData['npcs']>[number];
type Line = Npc['lines'][number];
type Cond = NonNullable<Npc['entries'][number]['when']>;
type Effect = Line['effects'][number];

const base = 'data/mapcraft-data/function/npc';
const fn = (path: string) => `mapcraft-data:npc/${path}`;
const text = (lines: string[]) => lines.join('\n') + '\n';
const component = (s: string) => `{text:${snbt(s)}}`;
const label = (key: string, fallback: string) => `{translate:"MC.npc.${key}",fallback:"${fallback}"}`;
const YOU = `{translate:"MC.npc.you",fallback:"You",color:"aqua",bold:true}`;
const BLANK = `tellraw @s {text:"${'\\n'.repeat(20)}"}`;
// a choice in the chat: the selected one marked and underlined, one that ends the talk in italics
const row = (text: string, selected: boolean, ends: boolean) => {
	const color = ends ? (selected ? 'gray' : 'dark_gray') : selected ? 'white' : 'gray';
	const inner = selected ? text.replace(/}$/, ',underlined:true}') : text;
	return `{text:"${selected ? '  \u25b6 ' : '     '}",color:"${color}"${ends ? ',italic:true' : ''},extra:[${inner}]}`;
};

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
	const write = (path: string, lines: string[]) => {
		files[`${base}/${path}.mcfunction`] = text(lines);
	};
	const scopeOf = (name: string) => (map.flags ?? []).find((f) => f.name === name)?.scope;
	const holder = (name: string) => flagHolder({ flag: name }, scopeOf(name));
	const test = (c: Cond) => compare(c.op, c.value, holder(c.flag));
	const run = (e: Effect): string[] => {
		if (e.type === 'flow') return [`function mapcraft-data:flow/${e.flow}/entry`];
		if (e.type === 'cutscene') return [`function mapcraft:cutscene/play {id:${e.cutscene}}`];
		// scoreboard add/remove take no negative amount: flip the operation
		const [op, v] = e.op === 'set' ? (['set', e.value] as const) : e.value < 0 ? ([e.op === 'add' ? 'remove' : 'add', -e.value] as const) : ([e.op, e.value] as const);
		return [`scoreboard players ${op} ${holder(e.flag)} ${v}`, `function #mapcraft-data:on/flag/${e.flag}`];
	};

	const npcs = [...(map.npcs ?? [])].sort((a, b) => a.id - b.id);
	const tick: string[] = [];
	const presence: string[] = [];
	const loads = ['kill @e[type=minecraft:mannequin,tag=mapcraft.npc]', 'kill @e[type=minecraft:interaction,tag=mapcraft.npc.click]', 'scoreboard players set #t MC_Npc 9'];
	let code = 0;

	for (const n of npcs) {
		const tag = `mapcraft.npc.${n.id}`;
		const mannequin = `@e[type=minecraft:mannequin,tag=${tag}]`;
		const near = 'if entity @p[distance=..4]';
		loads.push(`data modify storage mapcraft:npc p${n.id} set value {x:${dec(n.x)}d,y:${dec(n.y)}d,z:${dec(n.z)}d,rx:${dec(n.rx)}f}`);
		tick.push(`execute as ${mannequin} at @s run function ${fn(`${n.id}/tick`)}`);
		presence.push(`function ${fn(`${n.id}/presence`)}`);

		const profile = n.skin.type === 'player' ? `"${n.skin.name}"` : `{texture:"${n.skin.texture}"}`;
		// \u0024 keeps a "$(" typed in the name from being read as a macro argument
		const name = component(n.name).replace(/\$/g, '\\u0024');
		write(`${n.id}/spawn`, [
			`$summon minecraft:mannequin $(x) $(y) $(z) {Rotation:[$(rx)f,0.0f],Tags:["mapcraft.npc","${tag}"],profile:${profile},CustomName:${name},CustomNameVisible:1b,immovable:1b,hide_description:1b,Invulnerable:1b,PersistenceRequired:1b,Silent:1b}`,
			`$summon minecraft:interaction $(x) $(y) $(z) {width:0.8f,height:2.0f,response:1b,Tags:["mapcraft.npc.click","${tag}"]}`,
			// a macro prints 64.0d as 64, and summon shifts an integer X/Z by +0.5: set the exact position afterwards
			`$data modify entity @e[tag=${tag},limit=1,type=minecraft:mannequin] Pos set value [$(x)d,$(y)d,$(z)d]`,
			`scoreboard players set @e[tag=${tag}] MC_NpcId ${n.id}`,
		]);

		const own = [`tp @e[type=minecraft:interaction,tag=mapcraft.npc.click,tag=${tag}] ~ ~ ~`];
		if (n.look) own.push(`execute anchored eyes ${near} run rotate @s facing entity @p eyes`);
		if (n.glow) {
			own.push(
				`execute ${near} unless data entity @s {Glowing:1b} run data merge entity @s {Glowing:1b}`,
				`execute unless entity @p[distance=..4] if data entity @s {Glowing:1b} run data merge entity @s {Glowing:0b}`,
				`execute as @a[distance=..3] run title @s actionbar ${label('talk', 'Right click to talk')}`,
			);
		}
		write(`${n.id}/tick`, own);

		write(`${n.id}/presence`, [
			'scoreboard players set #want MC_Npc 1',
			`execute if score #hide${n.id} MC_Npc matches 1 run scoreboard players set #want MC_Npc 0`,
			`execute if score #busy${n.id} MC_Npc matches 1 run scoreboard players set #want MC_Npc 0`,
			...(n.zone === undefined ? [] : [`execute unless entity @a[tag=mc.z.${n.zone}] run scoreboard players set #want MC_Npc 0`]),
			`execute if score #want MC_Npc matches 1 unless entity ${mannequin} run function ${fn(`${n.id}/spawn`)} with storage mapcraft:npc p${n.id}`,
			`execute if score #want MC_Npc matches 0 run kill @e[tag=${tag}]`,
		]);

		// called by the default pack once the talk is over (built_in/npc/ended)
		write(`${n.id}/end`, [`function #mapcraft-data:on/npc/${n.id}/end`]);

		write(`${n.id}/talk`, [
			`function #mapcraft-data:on/npc/${n.id}/talk`,
			...n.entries.map((e) => `${e.when ? `execute ${test(e.when)} run ` : ''}return run function ${fn(`${n.id}/line/${e.line}`)}`),
			// no unconditional entry: when nothing matched (or no entry is written) the dialogue starts at the first line
			...(n.lines.length && !n.entries.some((e) => !e.when) ? [`function ${fn(`${n.id}/line/${n.lines[0].id}`)}`] : []),
		]);

		const next = (line?: number) => [line === undefined ? 'function mapcraft:npc/conv/end' : `function ${fn(`${n.id}/line/${line}`)}`];
		// the reply the player just chose, shown above the next line: one s/<code> per choice
		const said = (text: string) => `tellraw @s [${YOU},{text:" : ",color:"gray"},{text:${snbt(text)},color:"gray"}]`;
		for (const l of n.lines) {
			const out = l.effects.flatMap(run);
			if (l.speaker === 'npc' && n.timbre) out.push(`execute at @e[type=minecraft:mannequin,limit=1,tag=${tag}] run playsound ${n.timbre} voice @s ~ ~ ~`);
			if (l.voice !== undefined) out.push(`function mapcraft:sound/say {sound:${snbt(l.voice)}}`);
			out.push(
				`scoreboard players set @s MC_NpcTalk ${n.id}`,
				`scoreboard players set @s MC_NpcLine ${l.id}`,
				'scoreboard players set @s MC_NpcSel 0',
				// the shot: on the speaker (1 the NPC, 3 the player's double)
				`scoreboard players set @s MC_NpcCam ${l.speaker === 'npc' ? 1 : 3}`,
				`scoreboard players set #cine MC_Npc ${n.cinematic ? 1 : 0}`,
				'function mapcraft:npc/conv/enter',
			);
			write(`${n.id}/line/${l.id}`, out);

			// view: the chat pushed up, the reply that led here, the line, then the choices (the selected one: MC_NpcSel among the visible)
			const speaker = l.speaker === 'npc' ? `{text:${snbt(n.name)},color:"gold",bold:true}` : YOU;
			const view = [BLANK, 'execute if score @s MC_NpcSaid matches 1.. run function mapcraft:npc/conv/said', `tellraw @s [${speaker},{text:" : ",color:"gray"},{text:${snbt(l.text)}}]`, 'scoreboard players set #i MC_Npc 0'];
			const pick = ['scoreboard players set #i MC_Npc 0'];
			for (const c of l.choices) {
				code += 1;
				// a choice hidden by its condition is skipped: #i counts the visible ones
				const at = (sub: string, cmd: string) => {
					const subs = [c.when && test(c.when), sub].filter(Boolean);
					return subs.length ? `execute ${subs.join(' ')} run ${cmd}` : cmd;
				};
				const ends = c.next === undefined;
				const text = `{text:${snbt(c.text)}}`;
				view.push(
					at('if score #i MC_Npc = @s MC_NpcSel', `tellraw @s ${row(text, true, ends)}`),
					at('unless score #i MC_Npc = @s MC_NpcSel', `tellraw @s ${row(text, false, ends)}`),
					at('', 'scoreboard players add #i MC_Npc 1'),
				);
				pick.push(
					at('if score #i MC_Npc = @s MC_NpcSel', 'scoreboard players set #real MC_Npc 1'),
					at('if score #i MC_Npc = @s MC_NpcSel', `scoreboard players set @s MC_NpcPend ${code}`),
					at('', 'scoreboard players add #i MC_Npc 1'),
				);
				write(`c/${code}`, [...c.effects.flatMap(run), ...next(c.next)]);
				write(`s/${code}`, [said(c.text)]);
			}
			// no visible choice: Continue to the next line, or Close
			let fallback = 0;
			if (l.next !== undefined) {
				code += 1;
				fallback = code;
				write(`c/${code}`, next(l.next));
			}
			view.push(
				`execute if score #i MC_Npc matches 0 run tellraw @s ${row(l.next === undefined ? label('close', 'Close') : label('continue', 'Continue'), true, l.next === undefined)}`,
				'scoreboard players operation @s MC_NpcN = #i MC_Npc',
			);
			pick.push(`execute if score #i MC_Npc matches 0 run scoreboard players set @s MC_NpcPend ${fallback}`);
			write(`${n.id}/view/${l.id}`, view);
			write(`${n.id}/pick/${l.id}`, pick);
		}
	}

	write('load', loads);
	write('presence', ['scoreboard players set #t MC_Npc 0', ...presence]);
	write('tick', npcs.length
		? [
			...tick,
			'scoreboard players add #t MC_Npc 1',
			'execute if score #t MC_Npc matches 10.. run function mapcraft-data:npc/presence',
		]
		: ['# no npcs']);
	return { datapack: files };
}
