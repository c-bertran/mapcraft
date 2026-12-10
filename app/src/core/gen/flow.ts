import type { MapData } from '../mapFile.ts';
import { missingRefs } from '../flow/check.ts';
import { NODES, activatorOf, type FlowNode } from '../flow/registry.ts';
import { num } from '../flow/types.ts';

// Flows compile to mcfunctions: <flow>/entry (guards), <flow>/n<node> per node. Every event is a function tag that the owning module calls
// (zone.ts, cutscene.ts, the runtime's load and join); this generator writes all of them and lists the entry of the flows that listen.
const base = 'data/mapcraft-data/function/flow';
const tagBase = 'data/mapcraft-data/tags/function/on';
const lines = (l: string[]) => l.join('\n') + '\n';
const TPS = 20;

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
	const flags = map.flags ?? [];
	const tags = new Set<string>(['load', 'join', ...flags.map((f) => `flag/${f.name}`), ...map.cutscenes.flatMap((c) => [`cutscene/${c.id}/start`, `cutscene/${c.id}/end`]),
		...map.zones.flatMap((z) => ['enter', 'exit', 'inside', ...(z.entities ? ['entity_enter', 'entity_exit'] : [])].map((e) => `zone/${z.id}/${e}`))]);
	const listeners = new Map<string, string[]>();
	const objectives = new Set<string>(); // dummy objectives of the flows themselves, created on load
	const waitTags: string[] = []; // pending waits are dropped when their player joins again
	const consts = new Set<number>(); // tick counts used with `%=`
	const timers = new Set<number>();
	const off: number[] = [];

	for (const flow of [...(map.flows ?? [])].sort((a, b) => a.id - b.id)) {
		if (!flow.enabled) off.push(flow.id);
		const event = flow.nodes.find((n) => NODES[n.type].kind === 'event');
		if (!event) continue; // no event: compiles to nothing
		const f = flow.id;
		const hasActivator = activatorOf(event, map) !== 'none';
		const dir = `${base}/${f}`;
		const fn = (k: number) => `mapcraft-data:flow/${f}/n${k}`;
		const byId = new Map<number, FlowNode>(flow.nodes.map((n) => [n.id, n]));
		// The nodes a port leads to, top to bottom as drawn (n8n runs them in that order)
		const next = (from: number, port: string | undefined, prefix = '') => flow.links.filter((l) => l.from === from && l.port === port)
			.sort((a, b) => byId.get(a.to)!.y - byId.get(b.to)!.y || a.to - b.to).map((l) => `${prefix}function ${fn(l.to)}`);

		// entry: runtime off switch, throttle, limit, then the flow
		const w = event.with;
		const entry = [`execute if score #off${f} MC_Flow matches 1 run return 0`];
		const now = 'execute store result score #now MC_Flow run time query gametime';
		const every = Math.max(1, Math.round(num(w, 'every') * TPS));
		if (w.every !== undefined && every > 1) {
			consts.add(every);
			entry.push(now, `scoreboard players operation #now MC_Flow %= #t${every} MC_Flow`, 'execute unless score #now MC_Flow matches 0 run return 0');
		}
		if (w.limit === 'once_player' && hasActivator) entry.push(`execute if entity @s[tag=mc.f.${f}] run return 0`, `tag @s add mc.f.${f}`);
		else if (w.limit === 'once_player' || w.limit === 'once_map') entry.push(`execute if score #once${f} MC_Flow matches 1 run return 0`, `scoreboard players set #once${f} MC_Flow 1`);
		else if (w.limit === 'cooldown' && num(w, 'cooldown') > 0) {
			const holder = hasActivator ? `@s mc.fc.${f}` : `#cd${f} MC_Flow`;
			if (hasActivator) objectives.add(`mc.fc.${f}`);
			entry.push(now, `execute if score ${holder} > #now MC_Flow run return 0`, `scoreboard players operation ${holder} = #now MC_Flow`, `scoreboard players add ${holder} ${Math.ceil(num(w, 'cooldown') * TPS)}`);
		}
		files[`${dir}/entry.mcfunction`] = lines([...entry, ...next(event.id, undefined)]);
		if (!missingRefs(event, map).length) {
			const tag = NODES[event.type].tag?.(w);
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
			if (n.type === 'control.wait') {
				const ticks = Math.max(1, num(n.with, 'ticks'));
				const go = `${fn(n.id)}_go`;
				const hold = `mc.w.${f}.${n.id}`;
				if (hasActivator) {
					// schedule runs as the server and loses @s: each player keeps a deadline, and one resume call frees whoever is due
					objectives.add(hold);
					waitTags.push(hold);
					files[file] = lines([`execute store result score @s ${hold} run time query gametime`, `scoreboard players add @s ${hold} ${ticks}`, `tag @s add ${hold}`, `schedule function ${fn(n.id)}_resume ${ticks}t append`]);
					files[`${dir}/n${n.id}_resume.mcfunction`] = lines(['execute store result score #now MC_Flow run time query gametime', `execute as @e[tag=${hold}] if score @s ${hold} <= #now MC_Flow at @s run function ${go}`]);
					files[`${dir}/n${n.id}_go.mcfunction`] = lines([`tag @s remove ${hold}`, ...next(n.id, undefined)]);
				} else {
					files[file] = lines([`schedule function ${go} ${ticks}t append`]);
					files[`${dir}/n${n.id}_go.mcfunction`] = lines(next(n.id, undefined));
				}
				continue;
			}
			if (def.kind === 'condition') files[file] = lines([...(missing.length ? [...missing, `scoreboard players set ${ctx.result} 0`] : def.compile!(n.with, ctx)),
				...next(n.id, 'yes', `execute if score ${ctx.result} matches 1 run `), ...next(n.id, 'no', `execute if score ${ctx.result} matches 0 run `)]);
			else files[file] = lines([...(missing.length ? missing : def.compile!(n.with, ctx)), ...next(n.id, undefined)]);
			if (n.type === 'raw.file') files[`${dir}/user/n${n.id}.mcfunction`] = `# Flow ${f} node ${n.id}\n`;
		}
	}

	for (const tag of tags) files[`${tagBase}/${tag}.json`] = JSON.stringify({ values: listeners.get(tag) ?? [] }) + '\n';

	// load: objectives, constants, the initial values (only where not set yet), players already online, then the map.load event
	for (const p of timers) consts.add(p * TPS);
	const initial = (holder: string, objective: string, value: number) => `execute unless score ${holder} ${objective} = ${holder} ${objective} run scoreboard players set ${holder} ${objective} ${value}`;
	files[`${base}/load.mcfunction`] = lines([
		...flags.filter((x) => x.scope === 'player').map((x) => `scoreboard objectives add mcf.${x.name} dummy`),
		...[...objectives].map((o) => `scoreboard objectives add ${o} dummy`),
		...[...consts].sort((a, b) => a - b).map((c) => `scoreboard players set #t${c} MC_Flow ${c}`),
		...flags.filter((x) => x.scope === 'map').map((x) => initial(`#${x.name}`, 'MC_Flag', x.initial)),
		...off.map((id) => initial(`#off${id}`, 'MC_Flow', 1)),
		'execute as @a run function mapcraft-data:flow/init',
		'function #mapcraft-data:on/load',
	]);
	const player = flags.filter((x) => x.scope === 'player').map((x) => initial('@s', `mcf.${x.name}`, x.initial));
	files[`${base}/init.mcfunction`] = player.length ? lines(player) : '# no player flags\n';
	files[`${base}/join.mcfunction`] = lines(['function mapcraft-data:flow/init', ...waitTags.map((t) => `tag @s remove ${t}`), 'function #mapcraft-data:on/join']);
	// timers: one counter, each period reads it
	const periods = [...timers].sort((a, b) => a - b);
	files[`${base}/tick.mcfunction`] = periods.length ? lines(['scoreboard players add #tick MC_Flow 1', ...periods.flatMap((p) => [
		`scoreboard players operation #m MC_Flow = #tick MC_Flow`, `scoreboard players operation #m MC_Flow %= #t${p * TPS} MC_Flow`, `execute if score #m MC_Flow matches 0 run function #mapcraft-data:on/timer/${p}`])]) : '# no timers\n';
	return { datapack: files };
}
