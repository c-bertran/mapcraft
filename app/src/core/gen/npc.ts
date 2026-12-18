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
const button = (name: string, code: number) => `{label:${name},action:{type:"minecraft:run_command",command:"trigger MC_Npc set ${code}"}}`;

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
	const dispatch: string[] = [];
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

		write(`${n.id}/talk`, [
			`function #mapcraft-data:on/npc/${n.id}/talk`,
			...n.entries.map((e) => `${e.when ? `execute ${test(e.when)} run ` : ''}return run function ${fn(`${n.id}/line/${e.line}`)}`),
			// no unconditional entry: when nothing matched (or no entry is written) the dialogue starts at the first line
			...(n.lines.length && !n.entries.some((e) => !e.when) ? [`function ${fn(`${n.id}/line/${n.lines[0].id}`)}`] : []),
		]);

		const next = (line?: number) => (line === undefined ? [] : [`function ${fn(`${n.id}/line/${line}`)}`]);
		for (const l of n.lines) {
			const out = l.effects.flatMap(run);
			if (l.speaker === 'npc' && n.timbre) out.push(`execute at @e[type=minecraft:mannequin,limit=1,tag=${tag}] run playsound ${n.timbre} voice @s ~ ~ ~`);
			if (l.voice !== undefined) out.push(`function mapcraft:sound/say {sound:${snbt(l.voice)}}`);
			out.push(`data modify storage mapcraft:npc d set value {title:${l.speaker === 'npc' ? component(n.name) : label('you', 'You')},body:${component(l.text)},actions:[]}`);
			const add = (btn: string, when?: string) => `${when ? `execute ${when} run ` : ''}data modify storage mapcraft:npc d.actions append value ${btn}`;
			for (const c of l.choices) {
				code += 1;
				out.push(add(button(component(c.text), code), c.when && test(c.when)));
				write(`c/${code}`, [...c.effects.flatMap(run), ...next(c.next)]);
				dispatch.push(`execute if score @s MC_Npc matches ${code} run function ${fn(`c/${code}`)}`);
			}
			out.push('execute store result score #n MC_Npc run data get storage mapcraft:npc d.actions');
			if (l.next === undefined) {
				out.push(add(`{label:${label('close', 'Close')}}`, 'if score #n MC_Npc matches 0'));
			} else {
				code += 1;
				out.push(add(button(label('continue', 'Continue'), code), 'if score #n MC_Npc matches 0'));
				write(`c/${code}`, next(l.next));
				dispatch.push(`execute if score @s MC_Npc matches ${code} run function ${fn(`c/${code}`)}`);
			}
			out.push('function mapcraft:npc/dialog with storage mapcraft:npc d');
			write(`${n.id}/line/${l.id}`, out);
		}
	}

	write('load', loads);
	write('presence', ['scoreboard players set #t MC_Npc 0', ...presence]);
	write('dispatch', [...dispatch, 'scoreboard players set @s MC_Npc 0']);
	write('tick', npcs.length
		? [
			'execute as @a[scores={MC_Npc=1..}] at @s run function mapcraft-data:npc/dispatch',
			'scoreboard players enable @a MC_Npc',
			...tick,
			'scoreboard players add #t MC_Npc 1',
			'execute if score #t MC_Npc matches 10.. run function mapcraft-data:npc/presence',
		]
		: ['# no npcs']);
	return { datapack: files };
}
