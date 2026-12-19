import { EYE_HEIGHT, type MapData } from '../mapFile.ts';
import { faceChanges } from './face.ts';
import { resolveDialogue, soundId, sourceOf } from './sound.ts';
import { snbt } from '../flow/types.ts';
import { segment } from './geometry.ts';
import type { Vec3 } from './geometry.ts';
import { boneQuat, partPoses, partTransform } from './rig.ts';

type Cutscene = MapData['cutscenes'][number];
type Actor = Cutscene['actors'][number];
type Key = Actor['keys'][number];
type CameraKey = Cutscene['camera']['keys'][number];
type Rig = NonNullable<MapData['rigs']>[number];
type Npc = NonNullable<MapData['npcs']>[number];
type SceneSound = NonNullable<Cutscene['sounds']>[number];
export type Pose = [x: number, y: number, z: number, yaw: number, pitch: number];

const TPS = 20;
const NPC_ENTITY = 'minecraft:mannequin';
const STEP = 4;
const base = 'data/mapcraft-data/function/cutscene';
const overlay = 'data/mapcraft-editor-data/function/overlay/cutscene';
const COLOR_PATH = 0xff8800;
const COLOR_DIR = 0xffffff;
const ACTOR_COLORS = [0x33aaff, 0x66cc66, 0xcc66ff, 0xffff55];
const VIEWER = '@a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId';
const ACTOR = '@e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId';

// Always a decimal point: summon/tp/positioned shift integer X/Z by +0.5. Brigadier reads no exponent.
const onum = (n: number, digits = 4) => {
	const s = String(Number(n.toFixed(digits)) + 0);
	return s.includes('.') ? s : `${s}.0`;
};
const onumf = (n: number) => `${onum(n)}f`;
const list3 = (v: readonly number[]) => `[${v.map(onumf).join(',')}]`;
const text = (lines: string[]) => lines.join('\n') + '\n';
const tickOf = (seconds: number) => Math.round(seconds * TPS);
const pos3 = (v: readonly number[]) => v.slice(0, 3).map((n) => onum(n)).join(' ');
const rot2 = (p: readonly number[]) => `${onum(p[3], 2)} ${onum(p[4], 2)}`;
const kv = (prefix: string, v: readonly number[]) => [...'xyzw'].slice(0, v.length).map((k, i) => `${prefix}${k}:${onum(v[i])}`);
const fmt = (p: readonly number[]) => `${pos3(p)} ${rot2(p)}`;

type Curve = (t: number) => number;
const bezier = (x1: number, y1: number, x2: number, y2: number): Curve => {
	const at = (a: number, b: number, s: number) => 3 * a * (1 - s) ** 2 * s + 3 * b * (1 - s) * s ** 2 + s ** 3;
	return (t) => {
		let lo = 0;
		let hi = 1;
		for (let i = 0; i < 40; i++) {
			const mid = (lo + hi) / 2;
			if (at(x1, x2, mid) < t) lo = mid;
			else hi = mid;
		}
		return at(y1, y2, (lo + hi) / 2);
	};
};
const curves: Record<string, Curve> = {
	'ease': bezier(0.25, 0.1, 0.25, 1),
	'ease-in': bezier(0.42, 0, 1, 1),
	'ease-out': bezier(0, 0, 0.58, 1),
	'ease-in-out': bezier(0.42, 0, 0.58, 1),
};

const progress = (a: { t: number; transition: string }, b: { t: number }, time: number) => {
	const span = b.t - a.t;
	const linear = span > 0 ? Math.min(1, Math.max(0, (time - a.t) / span)) : 1;
	return (curves[a.transition.replace(/_/g, '-')] ?? ((t: number) => t))(linear);
};

type PoseParts = Partial<Record<(typeof POSE_PARTS)[number], number[]>>;
const POSE_PARTS = ['Head', 'Body', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg'] as const;
// Vanilla armor stand defaults (minecraft.wiki, Armor Stand)
const POSE_DEFAULT: Record<(typeof POSE_PARTS)[number], number[]> = {
	Head: [0, 0, 0], Body: [0, 0, 0], LeftArm: [-10, 0, -10], RightArm: [-15, 0, 10], LeftLeg: [-1, 0, -1], RightLeg: [1, 0, 1],
};
const roundPose = (p: PoseParts): PoseParts => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v.map((n) => Number(n.toFixed(2)) + 0)]));

// Reads only `Pose:{Head:[x,y,z],...}`: undefined when the data has no Pose, null when it has one that is not strictly that shape.
const parsePose = (data: string): PoseParts | undefined | null => {
	const start = /[{,]\s*Pose\s*:\s*\{/.exec(data);
	if (!start) return undefined;
	const num = '-?(?:\\d+\\.?\\d*|\\.\\d+)[fdFD]?';
	const body = /^((?:\s*(?:Head|Body|LeftArm|RightArm|LeftLeg|RightLeg)\s*:\s*\[[^\]]*\]\s*,?)*)\s*\}/.exec(data.slice(start.index + start[0].length));
	if (!body) return null;
	const pose: PoseParts = {};
	for (const m of body[1].matchAll(/(\w+)\s*:\s*\[([^\]]*)\]/g)) {
		const parts = m[2].split(',').map((s) => s.trim());
		if (parts.length !== 3 || !parts.every((s) => new RegExp(`^${num}$`).test(s))) return null;
		pose[m[1] as keyof PoseParts] = parts.map((s) => parseFloat(s));
	}
	return pose;
};

export const wrap180 = (d: number) => ((d + 180) % 360 + 360) % 360 - 180;

export function prepare<T extends Key>(keys: T[]): T[] {
	const ks = [...keys].sort((a, b) => a.t - b.t).map((k) => ({ ...k }));
	for (let i = 1; i < ks.length; i++) {
		const d = wrap180(ks[i].rx - ks[i - 1].rx);
		// A key's turn picks the way to the next key: right raises the yaw (clockwise from above)
		const turn = ks[i - 1].turn;
		ks[i].rx = ks[i - 1].rx + (turn === 'right' && d < 0 ? d + 360 : turn === 'left' && d > 0 ? d - 360 : d);
	}
	return ks;
}

const catmull = (p0: number, p1: number, p2: number, p3: number, u: number) =>
	0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);

export function sample(ks: Key[], time: number, smooth: boolean): Pose {
	let i = 0;
	while (i < ks.length - 2 && ks[i + 1].t <= time) i++;
	const u = progress(ks[i], ks[i + 1] ?? ks[i], time);
	const at = (j: number): Pose => {
		const k = ks[Math.max(0, Math.min(ks.length - 1, j))];
		return [k.x, k.y, k.z, k.rx, k.ry];
	};
	const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
	const pose = p1.map((_, n) => smooth ? catmull(p0[n], p1[n], p2[n], p3[n], u) : p1[n] + (p2[n] - p1[n]) * u) as Pose;
	pose[4] = Math.min(90, Math.max(-90, pose[4]));
	return pose;
}

export function rigTransforms(a: Actor, rig: Rig, f: number) {
	const time = f / TPS;
	const rot = (id: string) => {
		const ks = (a.bones ?? []).filter((b) => b.part === id).sort((x, y) => x.t - y.t);
		if (!ks.length) return boneQuat(0, 0, 0);
		let i = 0;
		while (i < ks.length - 1 && ks[i + 1].t <= time) i++;
		const l = ks[i];
		const r = ks[i + 1] ?? l;
		const u = progress(l, r, time);
		return boneQuat(l.rx + (r.rx - l.rx) * u, l.ry + (r.ry - l.ry) * u, l.rz + (r.rz - l.rz) * u);
	};
	const poses = partPoses(rig, rot);
	return new Map(rig.parts.map((p) => [p.id, partTransform(p, poses.get(p.id)!)]));
}

const rigPose = (a: Actor, rig: Rig, f: number) => new Map([...rigTransforms(a, rig, f)].map(([id, t]) => [
	id,
	`{left_rotation:${list3(t.left_rotation)},right_rotation:[0f,0f,0f,1f],translation:${list3(t.translation)},scale:${list3(t.scale)}}`,
]));

function cameraShots(c: Cutscene): CameraKey[][] {
	const shots: CameraKey[][] = [];
	for (const k of [...c.camera.keys].sort((a, b) => a.t - b.t)) {
		if (!shots.length || k.cut) shots.push([]);
		shots.at(-1)!.push(k);
	}
	return shots.map(prepare);
}

export function frames(c: Cutscene): Pose[] {
	const shots = cameraShots(c);
	const n = tickOf(shots.at(-1)!.at(-1)!.t);
	return Array.from({ length: n + 1 }, (_, f) => {
		const shot = [...shots].reverse().find((s) => tickOf(s[0].t) <= f) ?? shots[0];
		return sample(shot, f / TPS, c.camera.smooth);
	});
}

const component = (s: string) => JSON.stringify(s.replace(/\s*[\r\n]+\s*/g, ' '));

function dialogueCommands(d: ReturnType<typeof resolveDialogue>, ticksLong: number): string[] {
	const line = component(d.speaker ? `${d.speaker}: ${d.text}` : d.text);
	if (d.display === 'chat') return [`tellraw @s ${line}`];
	if (d.display === 'subtitle') return [`title @s actionbar ${line}`];
	return [`title @s times 5 ${ticksLong} 5`, `title @s subtitle ${component(d.text)}`, `title @s title ${component(d.speaker ?? '')}`];
}

function soundCommand(s: SceneSound, c: Cutscene): string {
	const play = `playsound ${s.sound} ${s.source} @s ~ ~ ~ ${s.volume} ${s.pitch}`;
	if (s.at === 'camera') return `execute as ${VIEWER} at @s run ${play}`;
	return `execute as @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneNum=${c.id},MC_CutsceneActor=${s.at}}] if score @s MC_CutsceneId = #id MC_CutsceneId at @s as ${VIEWER} run ${play}`;
}

function leave(c: Cutscene): string {
	const cam = '@e[type=item_display,tag=mapcraft.cutscene.this,limit=1]';
	if (c.end.mode === 'origin') return 'function mapcraft:built_in/cutscene/home/load';
	if (c.end.mode === 'last') return `execute positioned as ${cam} rotated as ${cam} run tp @s ~ ~-${EYE_HEIGHT} ~ ~ ~`;
	const e = c.end;
	return `tp @s ${fmt([e.x, e.y, e.z, e.rx, e.ry])}`;
}

function actorFiles(c: Cutscene, a: Actor, rig: Rig | undefined, npc: Npc | undefined, af: Pose[], from: number, files: Record<string, string>) {
	const dir = `${base}/${c.id}/actor/${a.id}`;
	const entity = npc ? NPC_ENTITY : rig ? 'minecraft:item_display' : a.entity;
	const flags = [
		!a.ai && 'NoAI:1b',
		a.silent && 'Silent:1b',
		a.invulnerable && 'Invulnerable:1b',
		!a.gravity && 'NoGravity:1b',
		'PersistenceRequired:1b',
		entity.endsWith('_display') && 'teleport_duration:3',
	].filter(Boolean).join(',');
	const parts = rig?.parts ?? [];
	const kind = (q: Rig['parts'][number]) => q.block !== undefined ? 'block' : 'item';
	const profile = npc?.skin.type === 'player' ? `"${npc.skin.name}"` : npc ? `{texture:"${npc.skin.texture}"}` : '';
	const look = npc ? [`data merge entity @s {profile:${profile},CustomName:{text:${snbt(npc.name)}},CustomNameVisible:1b,hide_description:1b}`] : [];
	files[`${dir}/spawn.mcfunction`] = text([
		...look,
		...(a.data ? [`data merge entity @s ${a.data}`] : []),
		`data merge entity @s {${flags}}`,
		'tag @s add mapcraft.cutscene.actor',
		'scoreboard players operation @s MC_CutsceneId = #id MC_CutsceneId',
		`scoreboard players set @s MC_CutsceneNum ${c.id}`,
		`scoreboard players set @s MC_CutsceneActor ${a.id}`,
		'scoreboard players set @s MC_CutsceneTick 0',
		`scoreboard players set @s MC_CutsceneLen ${af.length - 1}`,
		...(rig ? [
			'tag @s add mapcraft.cutscene.rig.new',
			...parts.map((q) => `execute summon minecraft:${kind(q)}_display run function mapcraft-data:cutscene/${c.id}/actor/${a.id}/part/${q.id}`),
			'tag @s remove mapcraft.cutscene.rig.new',
		] : []),
	]);
	if (!rig) return;
	const start = rigPose(a, rig, from);
	for (const q of parts) {
		const shown = q.block !== undefined
			? `block_state:"${q.block}"`
			: `item:{id:"${q.item}",count:1${q.model ? `,components:{"minecraft:item_model":"${q.model}"}` : ''}},item_display:"none"`;
		files[`${dir}/part/${q.id}.mcfunction`] = text([
			`data merge entity @s {${shown},transformation:${start.get(q.id)},interpolation_duration:0}`,
			'tag @s add mapcraft.cutscene.part',
			`tag @s add mapcraft.cutscene.p.${q.id}`,
			'ride @s mount @e[tag=mapcraft.cutscene.rig.new,limit=1]',
		]);
	}
}

export function generate(map: MapData): { datapack: Record<string, string>; editor: Record<string, string> } {
	const editor: Record<string, string> = {};
	const otick: string[] = [];
	const files: Record<string, string> = {};
	const scenes = [...map.cutscenes].sort((a, b) => a.id - b.id);
	for (const scene of scenes) {
		if (!scene.camera.keys.length) continue;
		const c = { ...scene, dialogue: scene.dialogue?.map((d) => resolveDialogue(map.sounds, d)) };
		drawOverlay(c, editor, otick);
		const dir = `${base}/${c.id}`;
		const fr = frames(c);
		const last = fr.length - 1;
		const ticks = new Map<number, string[]>();
		const atTick = (t: number, line: string) => ticks.set(t, [...ticks.get(t) ?? [], line]);
		const actorFrames: string[] = [];
		const command = (h: { command?: string }, file: string) => h.command ?? `function mapcraft-data:cutscene/${c.id}/${file}`;
		const each = [`execute if score #t MC_CutsceneTick matches 0..${last} run ${command(c.during, 'during')}`];
		const late = (what: string, id: number) => each.push(`# ${what} ${id} is after the cutscene end`);
		const lines = (c.dialogue ?? []).filter((d) => tickOf(d.t) <= last);

		for (const a of c.actors) {
			if (!a.keys.length) continue;
			const ks = prepare(a.keys);
			const from = Math.max(0, tickOf(a.from ?? 0), tickOf(ks[0].t));
			const to = Math.min(last, a.to === undefined || a.to === 'end' ? last : tickOf(a.to));
			if (from > to) continue;
			const af = Array.from({ length: to - from + 1 }, (_, i) => sample(ks, (from + i) / TPS, false));
			actorFrames.push(`data modify storage mapcraft:cutscene actors.c${c.id}.a${a.id} set value [${af.map((p) => `{p:"${fmt(p)}"}`).join(',')}]`);
			const rig = a.rig === undefined ? undefined : map.rigs?.find((r) => r.id === a.rig);
			const npc = a.npc === undefined ? undefined : map.npcs?.find((n) => n.id === a.npc);
			const p = af[0];
			const where = `execute positioned ${pos3(p)} rotated ${rot2(p)}`;
			atTick(from, `${where} summon ${npc ? NPC_ENTITY : rig ? 'minecraft:item_display' : a.entity} run function mapcraft-data:cutscene/${c.id}/actor/${a.id}/spawn`);

			const who = `execute as ${ACTOR} if score @s MC_CutsceneActor matches ${a.id}`;
			const states = [...a.states ?? []].sort((x, y) => x.t - y.t);
			for (const [i, st] of states.entries()) {
				const t = tickOf(st.t);
				if (t < from || t > to) each.push(`# Actor ${a.id} state at ${st.t} s is outside its window`);
				else atTick(t, `${who} run data merge entity @s ${st.data}`);
				const next = states[i + 1];
				if (!st.transition || !next || t < from || t > to) continue;
				const [pa, pb] = [parsePose(st.data), parsePose(next.data)];
				if (pa === null || pb === null) each.push(`# Actor ${a.id} state at ${st.t} s has a Pose that cannot be read: no easing`);
				else if (pa && pb) {
					let prev = roundPose(pa);
					for (let f = t + 1; f < Math.min(to + 1, tickOf(next.t)); f++) {
						const u = progress({ t: st.t, transition: st.transition }, next, f / TPS);
						const now = roundPose(Object.fromEntries(POSE_PARTS.filter((p) => pa[p] || pb[p]).map((p) => {
							const [x, y] = [pa[p] ?? POSE_DEFAULT[p], pb[p] ?? POSE_DEFAULT[p]];
							return [p, x.map((v, n) => v + (y[n] - v) * u)];
						})));
						const changed = POSE_PARTS.filter((p) => now[p]?.some((v, n) => v !== (prev[p] ?? POSE_DEFAULT[p])[n]));
						if (!changed.length) continue;
						atTick(f, `${who} run data merge entity @s {Pose:{${changed.map((p) => `${p}:${list3(now[p] ?? [])}`).join(',')}}}`);
						prev = { ...prev, ...Object.fromEntries(changed.map((p) => [p, now[p]])) };
					}
				}
			}
			for (const part of rig ? rig.parts.filter((q) => q.item !== undefined).map((q) => q.id) : [undefined]) {
				const on = part === undefined ? '' : ` on passengers if entity @s[tag=mapcraft.cutscene.p.${part}]`;
				for (const [t, model] of faceChanges(a, lines, from, to, part)) {
					atTick(t, `${who}${on} run data merge entity @s {item:{components:{"minecraft:item_model":"${model}"}}}`);
				}
			}
			if (rig) {
				const emitted = rigPose(a, rig, from);
				for (let s = from + 1; s < to; s += STEP) {
					for (const [pid, tf] of rigPose(a, rig, Math.min(s + STEP, to))) {
						if (emitted.get(pid) === tf) continue;
						emitted.set(pid, tf);
						atTick(s, `${who} on passengers if entity @s[tag=mapcraft.cutscene.p.${pid}] run data merge entity @s {transformation:${tf},interpolation_duration:${STEP},start_interpolation:0}`);
					}
				}
			}
			actorFiles(c, a, rig, npc, af, from, files);
		}

		for (const e of c.events) {
			const file = `event/${e.id}`;
			files[`${dir}/${file}.mcfunction`] = `# Cutscene ${c.id} event ${e.id}: runs as each viewer\n`;
			const start = tickOf(e.t);
			if (start > last) {
				late('Event', e.id);
				continue;
			}
			if (e.to === undefined) {
				atTick(start, `execute as ${VIEWER} at @s run ${command(e, file)}`);
			} else {
				const end = Math.min(last, e.to === 'end' ? last : tickOf(e.to));
				each.push(`execute if score #t MC_CutsceneTick matches ${start}..${end} run ${command(e, file)}`);
			}
			each.push(`execute if score #t MC_CutsceneTick matches ${start} run function #mapcraft-data:on/cutscene/${c.id}/event/${e.id}`);
		}

		for (const d of c.dialogue ?? []) {
			const start = tickOf(d.t);
			if (start > last) {
				late('Dialogue', d.id);
				continue;
			}
			const ticksLong = Math.max(1, tickOf(d.duration));
			const body = dialogueCommands(d, ticksLong);
			// The action bar fades after a few seconds: repeat it on every tick of the span.
			if (d.display === 'subtitle') each.push(`execute if score #t MC_CutsceneTick matches ${start}..${Math.min(last, start + ticksLong - 1)} run ${body[0]}`);
			else body.forEach((line) => atTick(start, `execute as ${VIEWER} run ${line}`));
			const voice = d.voice === undefined ? undefined : map.sounds.events.find((e) => e.path === d.voice);
			if (voice) {
				const speaking = d.actor !== undefined && c.actors.some((a) => a.id === d.actor);
				atTick(start, soundCommand({ id: d.id, t: d.t, sound: soundId(voice.path), source: sourceOf(voice) as SceneSound['source'], volume: 1, pitch: 1, at: speaking ? d.actor! : 'camera' }, c));
			}
		}

		for (const s of c.sounds ?? []) {
			const start = tickOf(s.t);
			if (start > last) late('Sound', s.id);
			else if (s.at !== 'camera' && !c.actors.some((a) => a.id === s.at)) each.push(`# Sound ${s.id} uses a missing actor`);
			else atTick(start, soundCommand(s, c));
		}

		for (const [t, list] of ticks) files[`${dir}/tick/${t}.mcfunction`] = text(list);
		const cuts = new Set(c.camera.keys.filter((k) => k.cut).map((k) => tickOf(k.t)));
		const frame = (p: Pose, t: number) => `{p:"${fmt(p)}"${ticks.has(t) ? ',e:1b' : ''}${cuts.has(t) ? ',c:1b' : ''}}`;
		files[`${dir}/init.mcfunction`] = text([
			`data modify storage mapcraft:cutscene frames.c${c.id} set value [${fr.map(frame).join(',')}]`,
			...actorFrames,
			`scoreboard players set @s MC_CutsceneLen ${last}`,
			'tag @s add mapcraft.cutscene.ok',
		]);
		files[`${dir}/ready.mcfunction`] = text([
			`execute if loaded ${fr[0].slice(0, 3).map(Math.floor).join(' ')} run scoreboard players set @s MC_CutsceneTick 0`,
			`execute if score @s MC_CutsceneTick matches 0 run tp @s ${fmt(fr[0])}`,
		]);
		files[`${dir}/goto.mcfunction`] = text([`tp @s ${fmt(fr[0])}`]);
		files[`${dir}/leave.mcfunction`] = text([leave(c)]);
		// on_start runs per joining viewer, on_end per leaving viewer (normal end, stop, disconnect): the NPCs return with the last one
		const npcs = [...new Set(c.actors.flatMap((a) => (a.npc === undefined ? [] : [a.npc])))];
		files[`${dir}/on_start.mcfunction`] = text([...npcs.map((n) => `scoreboard players set #busy${n} MC_Npc 1`), command(c.start, 'start'), `function #mapcraft-data:on/cutscene/${c.id}/start`]);
		files[`${dir}/on_end.mcfunction`] = text([
			...npcs.map((n) => `execute unless entity @a[tag=mapcraft.cutscene.viewer,scores={MC_CutsceneNum=${c.id}}] run scoreboard players set #busy${n} MC_Npc 0`),
			command(c.end_hook, 'end'),
			`function #mapcraft-data:on/cutscene/${c.id}/end`,
		]);
		files[`${dir}/each.mcfunction`] = text(each);
		for (const k of ['start', 'during', 'end']) files[`${dir}/${k}.mcfunction`] = `# Cutscene ${c.id} ${k}: runs as each viewer\n`;
	}
	editor[`${overlay}/tick.mcfunction`] = otick.length ? text(otick) : '# no cutscenes\n';
	return { datapack: files, editor };
}

function drawOverlay(c: Cutscene, editor: Record<string, string>, tick: string[]) {
	const tag = `mapcraft.ov.cutscene.${c.id}`;
	const bar = (a: Vec3, b: Vec3, color: number) => {
		const { pos, scale, quat } = segment(a, b);
		const args = [...kv('', pos), ...kv('s', scale), ...kv('q', quat)].join(',');
		return `function mapcraft-editor:overlay/spawn/bar {${args},color:${color},tag:"${tag}"}`;
	};
	const label = (k: Vec3, name: string, kind: string, id: number) =>
		`function mapcraft-editor:overlay/spawn/label {x:${onum(k[0])},y:${onum(k[1] + 0.5)},z:${onum(k[2])},text:${name},tag:"${tag}",kind:"${kind}",id:${id}}`;
	const ks = [...c.camera.keys].sort((a, b) => a.t - b.t);
	const shots = cameraShots(c);
	const lines: string[] = [];
	const smooth = c.camera.smooth;

	ks.forEach((k, i) => {
		const a: Vec3 = [k.x, k.y, k.z];
		if (i > 0 && !k.cut) {
			const prev = ks[i - 1];
			const shot = shots.find((s) => s.some((key) => key.t === k.t))!;
			const cuts = smooth ? 8 : 1;
			const at = (j: number): Vec3 => smooth ? sample(shot, prev.t + (k.t - prev.t) * j / cuts, true).slice(0, 3) as Vec3 : j ? a : [prev.x, prev.y, prev.z];
			for (let s = 0; s < cuts; s++) lines.push(bar(at(s), at(s + 1), COLOR_PATH));
		}
		const yaw = k.rx * Math.PI / 180;
		const pitch = k.ry * Math.PI / 180;
		lines.push(bar(a, [k.x - Math.sin(yaw) * Math.cos(pitch), k.y - Math.sin(pitch), k.z + Math.cos(yaw) * Math.cos(pitch)], COLOR_DIR));

		const pid = c.id * 1000 + i + 1;
		const seconds = Number(k.t.toFixed(2));
		const point = i < 999;
		lines.push(label(a, `"${i + 1} · ${seconds} s"`, point ? 'cutscenekey' : 'cutscene', point ? pid : c.id));
		if (!point) return;

		// MC_Gui codes 1000000000 + pid*10 + action (1 delete, 2 move to the player, 3 teleport, 4 preview), see built_in/gui/ovdialog_cutscene
		const code = 1000000000 + pid * 10;
		const args = `c:${c.id},n:${i + 1},t:${tickOf(k.t)}`;
		const title = `${c.name.replace(/["\\\r\n]/g, ' ').trim()} · point ${i + 1} · ${seconds} s`;
		editor[`${overlay}/k${pid}_dialog.mcfunction`] = `function mapcraft-editor:overlay/dialog/cutscene {title:"${title}",c1:${code + 1},c2:${code + 2},c3:${code + 3},c4:${code + 4}}\n`;
		editor[`${overlay}/k${pid}_do.mcfunction`] = text([
			`execute if score #ova mapcraft.state matches 1 run function mapcraft-editor:overlay/dialog/cutscene_delete {${args}}`,
			`execute if score #ova mapcraft.state matches 2 run function mapcraft-editor:overlay/dialog/cutscene_move {${args}}`,
			`execute if score #ova mapcraft.state matches 3 run tp @s ${fmt([k.x, k.y - EYE_HEIGHT, k.z, k.rx, k.ry])}`,
			`execute if score #ova mapcraft.state matches 4 run function mapcraft:cutscene/play_from {id:${c.id},t:${tickOf(k.t)}}`,
		]);
	});

	// Actor keys: overlay id (point id) = 100000000 + cutscene*10000 + actor*100 + key number, so cutscene < 1000, actor id < 100, key number < 100.
	// It never meets a camera id (cutscene*1000 + key number) below cutscene 100000; MC_Gui code = 1000000000 + pointid*10 + action stays under 2^31-1 (max 2099999994).
	// Same actions as the camera dialog, routed by the same ovdialog_cutscene; the move and delete ask the app with the actor id.
	c.actors.forEach((actor, i) => {
		const keys = prepare(actor.keys);
		const clean = (v: string) => v.replace(/["\\\r\n]/g, ' ').trim();
		keys.forEach((k, j) => {
			if (j) lines.push(bar([keys[j - 1].x, keys[j - 1].y, keys[j - 1].z], [k.x, k.y, k.z], ACTOR_COLORS[i % ACTOR_COLORS.length]));
			if (c.id >= 1000 || actor.id >= 100 || j >= 99) {
				if (!j) lines.push(label([k.x, k.y, k.z], JSON.stringify(actor.name), 'cutscene', c.id));
				return;
			}
			const pid = 100000000 + c.id * 10000 + actor.id * 100 + j + 1;
			const seconds = Number(k.t.toFixed(2));
			lines.push(label([k.x, k.y, k.z], JSON.stringify(`${actor.name} · ${j + 1} · ${seconds} s`), 'cutscenekey', pid));
			const code = 1000000000 + pid * 10;
			const args = `c:${c.id},a:${actor.id},n:${j + 1},t:${tickOf(k.t)}`;
			const title = `${clean(c.name)} · ${clean(actor.name)} · point ${j + 1} · ${seconds} s`;
			editor[`${overlay}/k${pid}_dialog.mcfunction`] = `function mapcraft-editor:overlay/dialog/cutscene {title:"${title}",c1:${code + 1},c2:${code + 2},c3:${code + 3},c4:${code + 4}}\n`;
			editor[`${overlay}/k${pid}_do.mcfunction`] = text([
				`execute if score #ova mapcraft.state matches 1 run function mapcraft-editor:overlay/dialog/cutscene_delete_actor {${args}}`,
				`execute if score #ova mapcraft.state matches 2 run function mapcraft-editor:overlay/dialog/cutscene_move_actor {${args}}`,
				`execute if score #ova mapcraft.state matches 3 run tp @s ${fmt([k.x, k.y, k.z, k.rx, k.ry])}`,
				`execute if score #ova mapcraft.state matches 4 run function mapcraft:cutscene/play_from {id:${c.id},t:${tickOf(k.t)}}`,
			]);
		});
	});

	editor[`${overlay}/${c.id}.mcfunction`] = text(lines);
	tick.push(`execute positioned ${pos3([ks[0].x, ks[0].y, ks[0].z])} if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=${tag},distance=..64] run function mapcraft-editor-data:overlay/cutscene/${c.id}`);
}
