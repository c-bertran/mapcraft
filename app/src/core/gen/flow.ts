import type { MapData } from '../mapFile.ts';
import { missingRefs } from '../flow/check.ts';
import { NODES, activatorOf, type FlowNode } from '../flow/registry.ts';
import { num } from '../flow/types.ts';
import { initial as start } from './initial.ts';
import { say, self, trace, txt } from './trace.ts';

// Flows compile to mcfunctions: <flow>/entry (guards), <flow>/n<node> per node. Every event is a function tag that the owning module calls
// (zone.ts, cutscene.ts, the runtime's load and join); this generator writes all of them and lists the entry of the flows that listen.
const base = 'data/mapcraft-data/function/flow';
const tagBase = 'data/mapcraft-data/tags/function/on';
const lines = (l: string[]) => l.join('\n') + '\n';
const TPS = 20;

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
	const flags = map.flags ?? [];
	const tags = new Set<string>(['load', 'join', 'respawn', ...flags.map((f) => `flag/${f.name}`),
		...map.advancements.map((a) => `advancement/${a.id}/done`),
		...map.cutscenes.flatMap((c) => [`cutscene/${c.id}/start`, `cutscene/${c.id}/end`, ...c.events.map((e) => `cutscene/${c.id}/event/${e.id}`)]),
		...map.zones.flatMap((z) => ['enter', 'exit', 'occupied', 'empty', 'inside', ...(z.entities ? ['entity_enter', 'entity_exit'] : [])].map((e) => `zone/${z.id}/${e}`))]);
	const listeners = new Map<string, string[]>();
	const objectives = new Set<string>(); // dummy objectives of the flows themselves, created on load
	const waitTags: string[] = []; // pending waits are dropped when their player joins again
	const consts = new Set<number>(); // tick counts used with `%=`
	const timers = new Set<number>();
	const starts: string[] = []; // enabled at start, per flow
	const debug: string[] = []; // flow/debug: each flow, its state and its event (datapack mapcraft:debug/check)

	for (const flow of [...(map.flows ?? [])].sort((a, b) => a.id - b.id)) {
		starts.push(...start(`#off${flow.id}`, `#init${flow.id}`, 'MC_Flow', flow.enabled ? 0 : 1));
		const f = flow.id;
		const label = txt(`flow ${f} "${flow.name}"`, 'light_purple');
		const event = flow.nodes.find((n) => NODES[n.type].kind === 'event');
		if (!event) { debug.push(say([label, txt(': no event, never runs', 'red')])); continue; } // no event: compiles to nothing
		const hasActivator = activatorOf(event, map) !== 'none';
		const dir = `${base}/${f}`;
		const fn = (k: number) => `mapcraft-data:flow/${f}/n${k}`;
		const byId = new Map<number, FlowNode>(flow.nodes.map((n) => [n.id, n]));
		// The nodes a port leads to, top to bottom as drawn (n8n runs them in that order)
		const next = (from: number, port: string | undefined, prefix = '') => flow.links.filter((l) => l.from === from && l.port === port)
			.sort((a, b) => byId.get(a.to)!.y - byId.get(b.to)!.y || a.to - b.to).map((l) => `${prefix}function ${fn(l.to)}`);

		// entry: runtime off switch, throttle, limit, then the flow
		const w = event.with;
		const skip = (why: string, when: string) => trace([label, txt(` skipped: ${why}`, 'yellow')], when);
		const entry = [skip('flow disabled', `if score #off${f} MC_Flow matches 1`), `execute if score #off${f} MC_Flow matches 1 run return 0`];
		const now = 'execute store result score #now MC_Flow run time query gametime';
		const every = Math.max(1, Math.round(num(w, 'every') * TPS));
		if (w.every !== undefined && every > 1) {
			consts.add(every);
			entry.push(now, `scoreboard players operation #now MC_Flow %= #t${every} MC_Flow`, 'execute unless score #now MC_Flow matches 0 run return 0');
		}
		if (w.limit === 'once_player' && hasActivator) entry.push(skip('already ran for this player (once per player)', `if entity @s[tag=mc.f.${f}]`), `execute if entity @s[tag=mc.f.${f}] run return 0`, `tag @s add mc.f.${f}`);
		else if (w.limit === 'once_player' || w.limit === 'once_map') entry.push(skip('already ran (once)', `if score #once${f} MC_Flow matches 1`), `execute if score #once${f} MC_Flow matches 1 run return 0`, `scoreboard players set #once${f} MC_Flow 1`);
		else if (w.limit === 'cooldown' && num(w, 'cooldown') > 0) {
			const holder = hasActivator ? `@s mc.fc.${f}` : `#cd${f} MC_Flow`;
			if (hasActivator) objectives.add(`mc.fc.${f}`);
			entry.push(now, skip('cooldown', `if score ${holder} > #now MC_Flow`), `execute if score ${holder} > #now MC_Flow run return 0`, `scoreboard players operation ${holder} = #now MC_Flow`, `scoreboard players add ${holder} ${Math.ceil(num(w, 'cooldown') * TPS)}`);
		}
		files[`${dir}/entry.mcfunction`] = lines([...entry, trace([label, txt(` runs on ${event.type}`), ...(hasActivator ? [txt(' for '), self] : [])]), ...next(event.id, undefined)]);
		const eventMissing = missingRefs(event, map);
		const listens = NODES[event.type].tag?.(w);
		if (eventMissing.length) debug.push(say([label, txt(`: its event refers to a missing ${eventMissing[0].kind} ${String(eventMissing[0].value)}, never runs`, 'red')]));
		else {
			debug.push(say([label, txt(` on ${listens ?? event.type}: `), txt('off', 'red')], `if score #off${f} MC_Flow matches 1`),
				say([label, txt(` on ${listens ?? event.type}: `), txt('on', 'green'), txt(`, limit ${w.limit ?? 'each'}`)], `unless score #off${f} MC_Flow matches 1`));
		}
		if (!eventMissing.length) {
			const tag = listens;
			if (tag !== undefined) {
				tags.add(tag);
				listeners.set(tag, [...(listeners.get(tag) ?? []), `mapcraft-data:flow/${f}/entry`]);
				if (tag.startsWith('timer/')) timers.add(Number(tag.slice('timer/'.length)));
			}
		}

		for (const n of flow.nodes) {
			const def = NODES[n.type];
			if (def.kind === 'event') continue;
			const ctx = { map, flow: f, node: n.id, result: `#c${f}_${n.id} MC_Flow` };
			const missing = missingRefs(n, map).map((r) => `# missing ${r.kind} ${String(r.value).replace(/\s+/g, ' ')}`);
			const file = `${dir}/n${n.id}.mcfunction`;
			const step = (what: string, color = 'gray') => trace([label, txt(` › n${n.id} ${what}`, color)]);
			const head = missing.length ? step(`${n.type}: missing ${missingRefs(n, map).map((r) => `${r.kind} ${String(r.value)}`).join(', ')}, does nothing`, 'red') : step(n.type);
			if (n.type === 'control.wait') {
				const ticks = Math.max(1, num(n.with, 'ticks'));
				const go = `${fn(n.id)}_go`;
				const hold = `mc.w.${f}.${n.id}`;
				if (hasActivator) {
					// schedule runs as the server and loses @s: each player keeps a deadline, and one resume call frees whoever is due
					objectives.add(hold);
					waitTags.push(hold);
					files[file] = lines([step(`waits ${ticks} ticks`), `execute store result score @s ${hold} run time query gametime`, `scoreboard players add @s ${hold} ${ticks}`, `tag @s add ${hold}`, `schedule function ${fn(n.id)}_resume ${ticks}t append`]);
					files[`${dir}/n${n.id}_resume.mcfunction`] = lines(['execute store result score #now MC_Flow run time query gametime', `execute as @e[tag=${hold}] if score @s ${hold} <= #now MC_Flow at @s run function ${go}`]);
					files[`${dir}/n${n.id}_go.mcfunction`] = lines([step('wait over'), `tag @s remove ${hold}`, ...next(n.id, undefined)]);
				} else {
					files[file] = lines([step(`waits ${ticks} ticks`), `schedule function ${go} ${ticks}t append`]);
					files[`${dir}/n${n.id}_go.mcfunction`] = lines([step('wait over'), ...next(n.id, undefined)]);
				}
				continue;
			}
			if (def.kind === 'condition') files[file] = lines([head, ...(missing.length ? [...missing, `scoreboard players set ${ctx.result} 0`] : def.compile!(n.with, ctx)),
				trace([label, txt(` › n${n.id} → `), txt('yes', 'green')], `if score ${ctx.result} matches 1`), trace([label, txt(` › n${n.id} → `), txt('no', 'red')], `if score ${ctx.result} matches 0`),
				...next(n.id, 'yes', `execute if score ${ctx.result} matches 1 run `), ...next(n.id, 'no', `execute if score ${ctx.result} matches 0 run `)]);
			else files[file] = lines([head, ...(missing.length ? missing : def.compile!(n.with, ctx)), ...next(n.id, undefined)]);
			if (n.type === 'raw.file') files[`${dir}/user/n${n.id}.mcfunction`] = `# Flow ${f} node ${n.id}\n`;
		}
	}

	for (const tag of tags) files[`${tagBase}/${tag}.json`] = JSON.stringify({ values: listeners.get(tag) ?? [] }) + '\n';

	// load: objectives, constants, the starting values (when the author changed them), players already online, then the map.load event
	for (const p of timers) consts.add(p * TPS);
	const initial = (holder: string, objective: string, value: number) => `execute unless score ${holder} ${objective} = ${holder} ${objective} run scoreboard players set ${holder} ${objective} ${value}`;
	files[`${base}/load.mcfunction`] = lines([
		...flags.filter((x) => x.scope === 'player').map((x) => `scoreboard objectives add mcf.${x.name} dummy`),
		...[...objectives].map((o) => `scoreboard objectives add ${o} dummy`),
		...[...consts].sort((a, b) => a - b).map((c) => `scoreboard players set #t${c} MC_Flow ${c}`),
		...flags.filter((x) => x.scope === 'map').flatMap((x) => start(`#${x.name}`, `#init.${x.name}`, 'MC_Flag', x.initial)),
		...starts,
		'execute as @a run function mapcraft-data:flow/init',
		'function #mapcraft-data:on/load',
	]);
	const player = flags.filter((x) => x.scope === 'player').map((x) => initial('@s', `mcf.${x.name}`, x.initial));
	files[`${base}/init.mcfunction`] = player.length ? lines(player) : '# no player flags\n';
	// a player alive again after a death (the runtime's main tick, built_in/flow/respawn)
	files[`${base}/respawn.mcfunction`] = 'function #mapcraft-data:on/respawn\n';
	files[`${base}/debug.mcfunction`] = lines(debug.length ? debug : [say([txt('The map has no flow.')])]);
	files[`${base}/join.mcfunction`] = lines(['function mapcraft-data:flow/init', ...waitTags.map((t) => `tag @s remove ${t}`), 'function #mapcraft-data:on/join']);
	// timers: one counter, each period reads it
	const periods = [...timers].sort((a, b) => a - b);
	files[`${base}/tick.mcfunction`] = periods.length ? lines(['scoreboard players add #tick MC_Flow 1', ...periods.flatMap((p) => [
		`scoreboard players operation #m MC_Flow = #tick MC_Flow`, `scoreboard players operation #m MC_Flow %= #t${p * TPS} MC_Flow`, `execute if score #m MC_Flow matches 0 run function #mapcraft-data:on/timer/${p}`])]) : '# no timers\n';
	return { datapack: files };
}
