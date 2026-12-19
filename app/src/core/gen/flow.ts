import type { MapData } from '../mapFile.ts';
import { missingRefs } from '../flow/check.ts';
import { NODES, activatorOf, type FlowNode } from '../flow/registry.ts';
import { num } from '../flow/types.ts';
import { initial as start } from './initial.ts';
import { say, self, trace, txt } from './trace.ts';

const base = 'data/mapcraft-data/function/flow';
const tagBase = 'data/mapcraft-data/tags/function/on';
const TPS = 20;
const NOW = 'execute store result score #now MC_Flow run time query gametime';
const text = (lines: string[]) => lines.join('\n') + '\n';

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
	const write = (path: string, lines: string[]) => {
		files[path] = text(lines);
	};
	const flags = map.flags ?? [];
	const playerFlags = flags.filter((x) => x.scope === 'player');
	const tags = new Set<string>([
		'load', 'join', 'respawn',
		...flags.map((f) => `flag/${f.name}`),
		...map.advancements.map((a) => `advancement/${a.id}/done`),
		...map.cutscenes.flatMap((c) => [`cutscene/${c.id}/start`, `cutscene/${c.id}/end`, ...c.events.map((e) => `cutscene/${c.id}/event/${e.id}`)]),
		...(map.npcs ?? []).flatMap((n) => [`npc/${n.id}/talk`, `npc/${n.id}/end`]),
		...map.zones.flatMap((z) => ['enter', 'exit', 'occupied', 'empty', 'inside', ...(z.entities ? ['entity_enter', 'entity_exit'] : [])].map((e) => `zone/${z.id}/${e}`)),
	]);
	const listeners = new Map<string, string[]>();
	const objectives = new Set<string>();
	const waitTags: string[] = [];
	const consts = new Set<number>();
	const timers = new Set<number>();
	const starts: string[] = [];
	const debug: string[] = [];

	for (const flow of [...(map.flows ?? [])].sort((a, b) => a.id - b.id)) {
		const f = flow.id;
		starts.push(...start(`#off${f}`, `#init${f}`, 'MC_Flow', flow.enabled ? 0 : 1));
		const label = txt(`flow ${f} "${flow.name}"`, 'light_purple');
		const event = flow.nodes.find((n) => NODES[n.type].kind === 'event');
		if (!event) {
			debug.push(say([label, txt(': no event, never runs', 'red')]));
			continue;
		}
		const hasActivator = activatorOf(event, map) !== 'none';
		const dir = `${base}/${f}`;
		const fn = (k: number) => `mapcraft-data:flow/${f}/n${k}`;
		const byId = new Map<number, FlowNode>(flow.nodes.map((n) => [n.id, n]));
		const next = (from: number, port: string | undefined, prefix = '') => flow.links
			.filter((l) => l.from === from && l.port === port)
			.sort((a, b) => byId.get(a.to)!.y - byId.get(b.to)!.y || a.to - b.to)
			.map((l) => `${prefix}function ${fn(l.to)}`);

		const w = event.with;
		const skip = (why: string, when: string) => trace([label, txt(` skipped: ${why}`, 'yellow')], when);
		const guard = (why: string, when: string) => [skip(why, when), `execute ${when} run return 0`];
		const entry = guard('flow disabled', `if score #off${f} MC_Flow matches 1`);
		const every = Math.max(1, Math.round(num(w, 'every') * TPS));
		if (w.every !== undefined && every > 1) {
			consts.add(every);
			entry.push(NOW, `scoreboard players operation #now MC_Flow %= #t${every} MC_Flow`, 'execute unless score #now MC_Flow matches 0 run return 0');
		}
		if (w.limit === 'once_player' && hasActivator) {
			entry.push(...guard('already ran for this player (once per player)', `if entity @s[tag=mc.f.${f}]`), `tag @s add mc.f.${f}`);
		} else if (w.limit === 'once_player' || w.limit === 'once_map') {
			entry.push(...guard('already ran (once)', `if score #once${f} MC_Flow matches 1`), `scoreboard players set #once${f} MC_Flow 1`);
		} else if (w.limit === 'cooldown' && num(w, 'cooldown') > 0) {
			const holder = hasActivator ? `@s mc.fc.${f}` : `#cd${f} MC_Flow`;
			if (hasActivator) objectives.add(`mc.fc.${f}`);
			entry.push(
				NOW,
				...guard('cooldown', `if score ${holder} > #now MC_Flow`),
				`scoreboard players operation ${holder} = #now MC_Flow`,
				`scoreboard players add ${holder} ${Math.ceil(num(w, 'cooldown') * TPS)}`,
			);
		}
		write(`${dir}/entry.mcfunction`, [
			...entry,
			trace([label, txt(` runs on ${event.type}`), ...(hasActivator ? [txt(' for '), self] : [])]),
			...next(event.id, undefined),
		]);

		const eventMissing = missingRefs(event, map);
		const listens = NODES[event.type].tag?.(w);
		if (eventMissing.length) {
			debug.push(say([label, txt(`: its event refers to a missing ${eventMissing[0].kind} ${String(eventMissing[0].value)}, never runs`, 'red')]));
		} else {
			const on = txt(` on ${listens ?? event.type}: `);
			debug.push(
				say([label, on, txt('off', 'red')], `if score #off${f} MC_Flow matches 1`),
				say([label, on, txt('on', 'green'), txt(`, limit ${w.limit ?? 'each'}`)], `unless score #off${f} MC_Flow matches 1`),
			);
			if (listens !== undefined) {
				tags.add(listens);
				listeners.set(listens, [...(listeners.get(listens) ?? []), `mapcraft-data:flow/${f}/entry`]);
				if (listens.startsWith('timer/')) timers.add(Number(listens.slice('timer/'.length)));
			}
		}

		for (const n of flow.nodes) {
			const def = NODES[n.type];
			if (def.kind === 'event') continue;
			const ctx = { map, flow: f, node: n.id, result: `#c${f}_${n.id} MC_Flow` };
			const refs = missingRefs(n, map);
			const missing = refs.map((r) => `# missing ${r.kind} ${String(r.value).replace(/\s+/g, ' ')}`);
			const file = `${dir}/n${n.id}.mcfunction`;
			const step = (what: string, color = 'gray') => trace([label, txt(` › n${n.id} ${what}`, color)]);
			const head = refs.length ? step(`${n.type}: missing ${refs.map((r) => `${r.kind} ${String(r.value)}`).join(', ')}, does nothing`, 'red') : step(n.type);
			if (n.type === 'control.wait') {
				const ticks = Math.max(1, num(n.with, 'ticks'));
				const go = `${fn(n.id)}_go`;
				const hold = `mc.w.${f}.${n.id}`;
				if (hasActivator) {
					objectives.add(hold);
					waitTags.push(hold);
					write(file, [
						step(`waits ${ticks} ticks`),
						`execute store result score @s ${hold} run time query gametime`,
						`scoreboard players add @s ${hold} ${ticks}`,
						`tag @s add ${hold}`,
						`schedule function ${fn(n.id)}_resume ${ticks}t append`,
					]);
					write(`${dir}/n${n.id}_resume.mcfunction`, [NOW, `execute as @e[tag=${hold}] if score @s ${hold} <= #now MC_Flow at @s run function ${go}`]);
					write(`${dir}/n${n.id}_go.mcfunction`, [step('wait over'), `tag @s remove ${hold}`, ...next(n.id, undefined)]);
				} else {
					write(file, [step(`waits ${ticks} ticks`), `schedule function ${go} ${ticks}t append`]);
					write(`${dir}/n${n.id}_go.mcfunction`, [step('wait over'), ...next(n.id, undefined)]);
				}
				continue;
			}
			if (def.kind === 'condition') {
				const result = ctx.result;
				const branch = (answer: string, color: string, value: number) => trace([label, txt(` › n${n.id} → `), txt(answer, color)], `if score ${result} matches ${value}`);
				write(file, [
					head,
					...(missing.length ? [...missing, `scoreboard players set ${result} 0`] : def.compile!(n.with, ctx)),
					branch('yes', 'green', 1),
					branch('no', 'red', 0),
					...next(n.id, 'yes', `execute if score ${result} matches 1 run `),
					...next(n.id, 'no', `execute if score ${result} matches 0 run `),
				]);
			} else {
				const ports = n.type === 'control.sequence' ? Array.from({ length: num(n.with, 'outputs') }, (_, i) => String(i + 1)) : [undefined];
				write(file, [head, ...(missing.length ? missing : def.compile!(n.with, ctx)), ...ports.flatMap((p) => next(n.id, p))]);
			}
			if (n.type === 'raw.file') files[`${dir}/user/n${n.id}.mcfunction`] = `# Flow ${f} node ${n.id}\n`;
		}
	}

	for (const tag of tags) files[`${tagBase}/${tag}.json`] = JSON.stringify({ values: listeners.get(tag) ?? [] }) + '\n';

	for (const p of timers) consts.add(p * TPS);
	const mapFlags = flags.filter((x) => x.scope === 'map');
	write(`${base}/load.mcfunction`, [
		...playerFlags.map((x) => `scoreboard objectives add mcf.${x.name} dummy`),
		...[...objectives].map((o) => `scoreboard objectives add ${o} dummy`),
		...[...consts].sort((a, b) => a - b).map((c) => `scoreboard players set #t${c} MC_Flow ${c}`),
		...mapFlags.flatMap((x) => start(`#${x.name}`, `#init.${x.name}`, 'MC_Flag', x.initial)),
		...starts,
		'execute as @a run function mapcraft-data:flow/init',
		'function #mapcraft-data:on/load',
	]);
	const init = playerFlags.map((x) => `execute unless score @s mcf.${x.name} = @s mcf.${x.name} run scoreboard players set @s mcf.${x.name} ${x.initial}`);
	files[`${base}/init.mcfunction`] = init.length ? text(init) : '# no player flags\n';
	write(`${base}/respawn.mcfunction`, ['function #mapcraft-data:on/respawn']);
	write(`${base}/debug.mcfunction`, debug.length ? debug : [say([txt('The map has no flow.')])]);
	write(`${base}/join.mcfunction`, ['function mapcraft-data:flow/init', ...waitTags.map((t) => `tag @s remove ${t}`), 'function #mapcraft-data:on/join']);
	const periods = [...timers].sort((a, b) => a - b);
	files[`${base}/tick.mcfunction`] = periods.length
		? text([
			'scoreboard players add #tick MC_Flow 1',
			...periods.flatMap((p) => [
				'scoreboard players operation #m MC_Flow = #tick MC_Flow',
				`scoreboard players operation #m MC_Flow %= #t${p * TPS} MC_Flow`,
				`execute if score #m MC_Flow matches 0 run function #mapcraft-data:on/timer/${p}`,
			]),
		])
		: '# no timers\n';
	return { datapack: files };
}
