import { EYE_HEIGHT, type MapData } from '../mapFile.ts';
import { faceChanges } from './face.ts';
import { resolveDialogue, soundId, sourceOf } from './sound.ts';
import { segment } from './geometry.ts';
import type { Vec3 } from './geometry.ts';
import { boneQuat, partPoses, partTransform } from './rig.ts';

// The runtime player (datapack mapcraft:built_in/cutscene) only applies what this computes: one absolute
// camera pose per tick, stored as frames, plus small per-cutscene functions it calls by name.
type Cutscene = MapData['cutscenes'][number];
type Key = Cutscene['actors'][number]['keys'][number];
type CameraKey = Cutscene['camera']['keys'][number];
export type Pose = [x: number, y: number, z: number, yaw: number, pitch: number];

const TPS = 20;
const STEP = 4; // ticks between two bone lines; each one interpolates over the next STEP ticks
const base = 'data/mapcraft-data/function/cutscene';
const overlay = 'data/mapcraft_editor_data/function/overlay/cutscene';
const COLOR_PATH = 0xff8800; // orange
const COLOR_DIR = 0xffffff; // white
// Always a decimal point: summon/tp/positioned shift integer X/Z by +0.5. Plain decimal: Brigadier reads no exponent.
const onum = (n: number, digits = 4) => { const s = String(Number(n.toFixed(digits)) + 0); return s.includes('.') ? s : `${s}.0`; };

type Curve = (t: number) => number;
const bezier = (x1: number, y1: number, x2: number, y2: number): Curve => {
	const at = (a: number, b: number, s: number) => 3 * a * (1 - s) ** 2 * s + 3 * b * (1 - s) * s ** 2 + s ** 3;
	return (t) => {
		let lo = 0, hi = 1;
		for (let i = 0; i < 40; i++) { // bisection on x(s) = t; x is monotonic for these presets
			const mid = (lo + hi) / 2;
			if (at(x1, x2, mid) < t) lo = mid; else hi = mid;
		}
		return at(y1, y2, (lo + hi) / 2);
	};
};
const curves: Record<string, Curve> = {
	'ease': bezier(0.25, 0.1, 0.25, 1), 'ease-in': bezier(0.42, 0, 1, 1),
	'ease-out': bezier(0, 0, 0.58, 1), 'ease-in-out': bezier(0.42, 0, 0.58, 1),
};
const linear: Curve = (t) => t;
export const curveOf = (transition: string): Curve => curves[transition.replace(/_/g, '-')] ?? linear;

const wrap180 = (d: number) => ((d + 180) % 360 + 360) % 360 - 180;

/** Keys by time, each yaw moved by whole turns so the camera turns the short way to it. */
export function prepare<T extends Key>(keys: T[]): T[] {
	const ks = [...keys].sort((a, b) => a.t - b.t).map((k) => ({ ...k }));
	for (let i = 1; i < ks.length; i++) ks[i].rx = ks[i - 1].rx + wrap180(ks[i].rx - ks[i - 1].rx);
	return ks;
}

const catmull = (p0: number, p1: number, p2: number, p3: number, u: number) =>
	0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);

/** Camera pose at `time` seconds on prepared keys; smooth = a Catmull-Rom curve through the keys instead of straight lines. */
export function sample(ks: Key[], time: number, smooth: boolean): Pose {
	let i = 0;
	while (i < ks.length - 2 && ks[i + 1].t <= time) i++;
	const a = ks[i], b = ks[i + 1] ?? a;
	const span = b.t - a.t;
	const u = curveOf(a.transition)(span > 0 ? Math.min(1, Math.max(0, (time - a.t) / span)) : 1);
	const at = (j: number): Pose => { const k = ks[Math.max(0, Math.min(ks.length - 1, j))]; return [k.x, k.y, k.z, k.rx, k.ry]; };
	const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
	const pose = p1.map((_, n) => smooth ? catmull(p0[n], p1[n], p2[n], p3[n], u) : p1[n] + (p2[n] - p1[n]) * u) as Pose;
	pose[4] = Math.min(90, Math.max(-90, pose[4]));
	return pose;
}

type Actor = Cutscene['actors'][number];
type Rig = NonNullable<MapData['rigs']>[number];
const onumf = (n: number) => `${onum(n)}f`;
const list3 = (v: readonly number[]) => `[${v.map(onumf).join(',')}]`;

/** The rig part transformations of an actor at tick f: bones sampled on their keys, then forward kinematics. */
export function rigTransforms(a: Actor, rig: Rig, f: number) {
	const time = f / TPS;
	const rot = (id: string) => {
		const ks = (a.bones ?? []).filter((b) => b.part === id).sort((x, y) => x.t - y.t);
		if (!ks.length) return boneQuat(0, 0, 0);
		let i = 0;
		while (i < ks.length - 1 && ks[i + 1].t <= time) i++;
		const l = ks[i], r = ks[i + 1] ?? l, span = r.t - l.t;
		const u = curveOf(l.transition)(span > 0 ? Math.min(1, Math.max(0, (time - l.t) / span)) : 1);
		return boneQuat(l.rx + (r.rx - l.rx) * u, l.ry + (r.ry - l.ry) * u, l.rz + (r.rz - l.rz) * u);
	};
	const poses = partPoses(rig, rot);
	return new Map(rig.parts.map((p) => [p.id, partTransform(p, poses.get(p.id)!)]));
}

/** rigTransforms as SNBT, rounded: equal strings mean the part did not move. */
function rigPose(a: Actor, rig: Rig, f: number): Map<string, string> {
	return new Map([...rigTransforms(a, rig, f)].map(([id, t]) => {
		return [id, `{left_rotation:${list3(t.left_rotation)},right_rotation:[0f,0f,0f,1f],translation:${list3(t.translation)},scale:${list3(t.scale)}}`];
	}));
}

const fmt = (p: Pose) => `${onum(p[0])} ${onum(p[1])} ${onum(p[2])} ${onum(p[3], 2)} ${onum(p[4], 2)}`;

/** One pose per tick, from tick 0 to the tick of the last key. */
export function frames(c: Cutscene): Pose[] {
	const shots = cameraShots(c);
	const n = Math.round(shots.at(-1)!.at(-1)!.t * TPS);
	return Array.from({ length: n + 1 }, (_, f) => {
		const shot = [...shots].reverse().find((s) => Math.round(s[0].t * TPS) <= f) ?? shots[0];
		return sample(shot, f / TPS, c.camera.smooth);
	});
}

function cameraShots(c: Cutscene): CameraKey[][] {
	const shots: CameraKey[][] = [];
	for (const k of [...c.camera.keys].sort((a, b) => a.t - b.t)) {
		if (!shots.length || k.cut) shots.push([]);
		shots.at(-1)!.push(k);
	}
	return shots.map((shot) => prepare(shot));
}

// One line of text as a JSON text component: JSON.stringify escapes quotes, backslashes and control characters; newlines become spaces.
const component = (text: string) => JSON.stringify(text.replace(/\s*[\r\n]+\s*/g, ' '));
type Dialogue = ReturnType<typeof resolveDialogue>;
export function dialogueCommands(d: Dialogue, ticksLong: number): string[] {
	const line = component(d.speaker ? `${d.speaker}: ${d.text}` : d.text);
	if (d.display === 'chat') return [`tellraw @s ${line}`];
	if (d.display === 'title') return [`title @s times 5 ${ticksLong} 5`, `title @s subtitle ${component(d.text)}`, `title @s title ${component(d.speaker ?? '')}`];
	return [`title @s actionbar ${line}`];
}

type SceneSound = NonNullable<Cutscene["sounds"]>[number];
// Runs as the cutscene camera. Camera: each viewer hears it where they stand; actor: it comes from that actor of this instance (skipped if it is not there).
export function soundCommand(s: SceneSound, c: Cutscene): string {
	const viewer = "@a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId";
	const play = `playsound ${s.sound} ${s.source} @s ~ ~ ~ ${s.volume} ${s.pitch}`;
	if (s.at === "camera") return `execute as ${viewer} at @s run ${play}`;
	return `execute as @e[tag=mapcraft.cutscene.actor,scores={MC_CutsceneNum=${c.id},MC_CutsceneActor=${s.at}}] if score @s MC_CutsceneId = #id MC_CutsceneId at @s as ${viewer} run ${play}`;
}

function leave(c: Cutscene): string {
	const cam = '@e[type=item_display,tag=mapcraft.cutscene.this,limit=1]';
	if (c.end.mode === 'origin') return 'function mapcraft:built_in/cutscene/home/load';
	if (c.end.mode === 'last') return `execute positioned as ${cam} rotated as ${cam} run tp @s ~ ~-${EYE_HEIGHT} ~ ~ ~`;
	const e = c.end;
	return `tp @s ${onum(e.x)} ${onum(e.y)} ${onum(e.z)} ${onum(e.rx, 2)} ${onum(e.ry, 2)}`;
}

export function generate(map: MapData): { datapack: Record<string, string>; editor: Record<string, string> } {
	const editor: Record<string, string> = {};
	const otick: string[] = [];
	const files: Record<string, string> = {};
	for (const c of [...map.cutscenes].sort((a, b) => a.id - b.id).map((x) => ({ ...x, dialogue: x.dialogue?.map((d) => resolveDialogue(map.sounds, d)) }))) {
		if (!c.camera.keys.length) continue; // no init: mapcraft:cutscene/play fails
		drawOverlay(c, editor, otick);
		const dir = `${base}/${c.id}`;
		const fr = frames(c);
		const first = fr[0];
		const last = fr.length - 1;
		const ticks = new Map<number, string[]>();
		const atTick = (t: number, line: string) => { const lines = ticks.get(t) ?? []; lines.push(line); ticks.set(t, lines); };
		const actorFrames: string[] = [];
		const command = (h: { command?: string }, file: string) => h.command ?? `function mapcraft-data:cutscene/${c.id}/${file}`;
		const each = [`execute if score #t MC_CutsceneTick matches 0..${last} run ${command(c.during, 'during')}`];
		for (const a of c.actors) {
			if (!a.keys.length) continue;
			const ks = prepare(a.keys);
			const from = Math.max(0, Math.round((a.from ?? 0) * TPS), Math.round(ks[0].t * TPS));
			const to = Math.min(last, a.to === undefined || a.to === 'end' ? last : Math.round(a.to * TPS));
			if (from > to) continue;
			const af = Array.from({ length: to - from + 1 }, (_, i) => sample(ks, (from + i) / TPS, false));
			actorFrames.push(`data modify storage mapcraft:cutscene actors.c${c.id}.a${a.id} set value [${af.map((p) => `{p:"${fmt(p)}"}`).join(',')}]`);
			const rig = a.rig === undefined ? undefined : map.rigs?.find((r) => r.id === a.rig);
			const entity = rig ? 'minecraft:item_display' : a.entity;
			const p = af[0];
			atTick(from, `execute positioned ${p.slice(0, 3).map((n) => onum(n)).join(' ')} rotated ${onum(p[3], 2)} ${onum(p[4], 2)} summon ${entity} run function mapcraft-data:cutscene/${c.id}/actor/${a.id}/spawn`);
			for (const st of a.states ?? []) {
				const t = Math.round(st.t * TPS);
				if (t < from || t > to) each.push(`# Actor ${a.id} state at ${st.t} s is outside its window`);
				else atTick(t, `execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId if score @s MC_CutsceneActor matches ${a.id} run data merge entity @s ${st.data}`);
			}
			const lines = (c.dialogue ?? []).filter((d) => Math.round(d.t * TPS) <= last);
			const who = `execute as @e[tag=mapcraft.cutscene.actor] if score @s MC_CutsceneId = #id MC_CutsceneId if score @s MC_CutsceneActor matches ${a.id}`;
			// A rig actor has one face channel per item part, reached through the passengers of its root.
			for (const part of rig ? rig.parts.filter((q) => q.item !== undefined).map((q) => q.id) : [undefined])
				for (const [t, model] of faceChanges(a, lines, from, to, part)) atTick(t, `${who}${part === undefined ? '' : ` on passengers if entity @s[tag=mapcraft.cutscene.p.${part}]`} run data merge entity @s {item:{components:{"minecraft:item_model":"${model}"}}}`);
			const parts = rig ? rigPose(a, rig, from) : undefined;
			if (rig && parts) {
				const emitted = new Map(parts);
				for (let s = from + 1; s < to; s += STEP) {
					for (const [pid, tf] of rigPose(a, rig, Math.min(s + STEP, to))) {
						if (emitted.get(pid) === tf) continue;
						emitted.set(pid, tf);
						atTick(s, `${who} on passengers if entity @s[tag=mapcraft.cutscene.p.${pid}] run data merge entity @s {transformation:${tf},interpolation_duration:${STEP},start_interpolation:0}`);
					}
				}
				for (const q of rig.parts) {
					const shown = q.block !== undefined ? `block_state:"${q.block}"` : `item:{id:"${q.item}",count:1${q.model ? `,components:{"minecraft:item_model":"${q.model}"}` : ''}},item_display:"none"`;
					files[`${dir}/actor/${a.id}/part/${q.id}.mcfunction`] = [
						`data merge entity @s {${shown},transformation:${parts.get(q.id)},interpolation_duration:0}`,
						'tag @s add mapcraft.cutscene.part', `tag @s add mapcraft.cutscene.p.${q.id}`,
						'ride @s mount @e[tag=mapcraft.cutscene.rig.new,limit=1]',
					].join('\n') + '\n';
				}
			}
			const flags = [!a.ai && 'NoAI:1b', a.silent && 'Silent:1b', a.invulnerable && 'Invulnerable:1b', !a.gravity && 'NoGravity:1b', 'PersistenceRequired:1b', entity.endsWith('_display') && 'teleport_duration:3'].filter(Boolean).join(',');
			files[`${dir}/actor/${a.id}/spawn.mcfunction`] = [
				...(a.data ? [`data merge entity @s ${a.data}`] : []), `data merge entity @s {${flags}}`,
				'tag @s add mapcraft.cutscene.actor', 'scoreboard players operation @s MC_CutsceneId = #id MC_CutsceneId',
				`scoreboard players set @s MC_CutsceneNum ${c.id}`, `scoreboard players set @s MC_CutsceneActor ${a.id}`,
				'scoreboard players set @s MC_CutsceneTick 0', `scoreboard players set @s MC_CutsceneLen ${af.length - 1}`,
				...(rig ? ['tag @s add mapcraft.cutscene.rig.new', ...rig.parts.map((q) => `execute summon minecraft:${q.block !== undefined ? 'block' : 'item'}_display run function mapcraft-data:cutscene/${c.id}/actor/${a.id}/part/${q.id}`), 'tag @s remove mapcraft.cutscene.rig.new'] : []),
			].join('\n') + '\n';
		}
		for (const e of c.events) {
			const file = `event/${e.id}`;
			files[`${dir}/${file}.mcfunction`] = `# Cutscene ${c.id} event ${e.id}: runs as each viewer\n`;
			const start = Math.round(e.t * TPS);
			if (start > last) { each.push(`# Event ${e.id} is after the cutscene end`); continue; }
			if (e.to === undefined) atTick(start, `execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId at @s run ${command(e, file)}`);
			else each.push(`execute if score #t MC_CutsceneTick matches ${start}..${Math.min(last, e.to === 'end' ? last : Math.round(e.to * TPS))} run ${command(e, file)}`);
			// the flows' "cutscene reaches event" (tag written by the flow generator), once per viewer at the start time
			each.push(`execute if score #t MC_CutsceneTick matches ${start} run function #mapcraft-data:on/cutscene/${c.id}/event/${e.id}`);
		}
		for (const d of c.dialogue ?? []) {
			const start = Math.round(d.t * TPS);
			if (start > last) { each.push(`# Dialogue ${d.id} is after the cutscene end`); continue; }
			const ticksLong = Math.max(1, Math.round(d.duration * TPS));
			const body = dialogueCommands(d, ticksLong);
			// The action bar fades after a few seconds: repeat it on every tick of the span (each runs as the viewer).
			if (d.display === 'subtitle') each.push(`execute if score #t MC_CutsceneTick matches ${start}..${Math.min(last, start + ticksLong - 1)} run ${body[0]}`);
			else for (const line of body) atTick(start, `execute as @a[tag=mapcraft.cutscene.viewer] if score @s MC_CutsceneId = #id MC_CutsceneId run ${line}`);
			// The voice comes from the speaking actor when it has one, else plays at each viewer.
			const voice = d.voice === undefined ? undefined : map.sounds.events.find((e) => e.path === d.voice);
			if (voice) atTick(start, soundCommand({ id: d.id, t: d.t, sound: soundId(voice.path), source: sourceOf(voice) as SceneSound['source'], volume: 1, pitch: 1, at: d.actor !== undefined && c.actors.some((a) => a.id === d.actor) ? d.actor : 'camera' }, c));
		}
		for (const s of c.sounds ?? []) {
			const start = Math.round(s.t * TPS);
			if (start > last) each.push(`# Sound ${s.id} is after the cutscene end`);
			else if (s.at !== "camera" && !c.actors.some((a) => a.id === s.at)) each.push(`# Sound ${s.id} uses a missing actor`);
			else atTick(start, soundCommand(s, c));
		}
		for (const [t, lines] of ticks) files[`${dir}/tick/${t}.mcfunction`] = lines.join('\n') + '\n';
		const cuts = new Set(c.camera.keys.filter((k) => k.cut).map((k) => Math.round(k.t * TPS)));
		files[`${dir}/init.mcfunction`] = [
			`data modify storage mapcraft:cutscene frames.c${c.id} set value [${fr.map((p, t) => `{p:"${fmt(p)}"${ticks.has(t) ? ',e:1b' : ''}${cuts.has(t) ? ',c:1b' : ''}}`).join(',')}]`,
			...actorFrames,
			`scoreboard players set @s MC_CutsceneLen ${fr.length - 1}`,
			'tag @s add mapcraft.cutscene.ok',
		].join('\n') + '\n';
		files[`${dir}/ready.mcfunction`] = [
			`execute if loaded ${first.slice(0, 3).map(Math.floor).join(' ')} run scoreboard players set @s MC_CutsceneTick 0`,
			`execute if score @s MC_CutsceneTick matches 0 run tp @s ${fmt(first)}`,
		].join('\n') + '\n';
		files[`${dir}/goto.mcfunction`] = `tp @s ${fmt(first)}\n`;
		files[`${dir}/leave.mcfunction`] = leave(c) + '\n';
		files[`${dir}/on_start.mcfunction`] = `${command(c.start, 'start')}\nfunction #mapcraft-data:on/cutscene/${c.id}/start\n`;
		files[`${dir}/on_end.mcfunction`] = `${command(c.end_hook, 'end')}\nfunction #mapcraft-data:on/cutscene/${c.id}/end\n`;
		files[`${dir}/each.mcfunction`] = each.join('\n') + '\n';
		for (const k of ['start', 'during', 'end']) files[`${dir}/${k}.mcfunction`] = `# Cutscene ${c.id} ${k}: runs as each viewer\n`; // user-edited
	}
	editor[`${overlay}/tick.mcfunction`] = otick.length ? otick.join('\n') + '\n' : '# no cutscenes\n';
	return { datapack: files, editor };
}

// rx = yaw, ry = pitch; the path follows the frames (curved when smooth), the white bar is where each key looks.
function drawOverlay(c: Cutscene, editor: Record<string, string>, tick: string[]) {
	const tag = `mapcraft.ov.cutscene.${c.id}`;
	const bar = (a: Vec3, b: Vec3, color: number) => {
		const { pos, scale, quat } = segment(a, b);
		return `function mapcraft_editor:overlay/spawn/bar {x:${onum(pos[0])},y:${onum(pos[1])},z:${onum(pos[2])},sx:${onum(scale[0])},sy:${onum(scale[1])},sz:${onum(scale[2])},qx:${onum(quat[0])},qy:${onum(quat[1])},qz:${onum(quat[2])},qw:${onum(quat[3])},color:${color},tag:"${tag}"}`;
	};
	const ks = [...c.camera.keys].sort((a, b) => a.t - b.t);
	const shots = cameraShots(c);
	const lines: string[] = [];
	ks.forEach((k, i) => {
		const a: Vec3 = [k.x, k.y, k.z];
		if (i > 0 && !k.cut) {
			const prev = ks[i - 1];
			const shot = shots.find((s) => s.some((key) => key.t === k.t))!;
			const cuts = c.camera.smooth ? 8 : 1;
			for (let s = 0; s < cuts; s++) {
				const p = (j: number): Vec3 => c.camera.smooth ? sample(shot, prev.t + (k.t - prev.t) * j / cuts, true).slice(0, 3) as Vec3 : (j ? a : [prev.x, prev.y, prev.z]);
				lines.push(bar(p(s), p(s + 1), COLOR_PATH));
			}
		}
		const yaw = k.rx * Math.PI / 180, pitch = k.ry * Math.PI / 180; // look dir: yaw 0 = +Z, pitch + = down
		lines.push(bar(a, [k.x - Math.sin(yaw) * Math.cos(pitch), k.y - Math.sin(pitch), k.z + Math.cos(yaw) * Math.cos(pitch)], COLOR_DIR));
		// The point label carries cutscene*1000 + key number (1..999): left click opens the cutscene, right click its point dialog.
		const pid = c.id * 1000 + i + 1, tk = Math.round(k.t * TPS);
		const point = i < 999;
		lines.push(`function mapcraft_editor:overlay/spawn/label {x:${onum(k.x)},y:${onum(k.y + 0.5)},z:${onum(k.z)},text:"${i + 1} · ${Number(k.t.toFixed(2))} s",tag:"${tag}",kind:"${point ? "cutscenekey" : "cutscene"}",id:${point ? pid : c.id}}`);
		if (!point) return;
		// MC_Gui codes 1000000000 + pid*10 + action (1 delete, 2 move to the player, 3 teleport, 4 preview), see built_in/gui/ovdialog_cutscene
		const code = 1000000000 + pid * 10, args = `c:${c.id},n:${i + 1},t:${tk}`;
		const title = `${c.name.replace(/["\\\r\n]/g, " ").trim()} · point ${i + 1} · ${Number(k.t.toFixed(2))} s`;
		editor[`${overlay}/k${pid}_dialog.mcfunction`] = `function mapcraft_editor:overlay/dialog/cutscene {title:"${title}",c1:${code + 1},c2:${code + 2},c3:${code + 3},c4:${code + 4}}\n`;
		editor[`${overlay}/k${pid}_do.mcfunction`] = [
			`execute if score #ova mapcraft.state matches 1 run function mapcraft_editor:overlay/dialog/cutscene_delete {${args}}`,
			`execute if score #ova mapcraft.state matches 2 run function mapcraft_editor:overlay/dialog/cutscene_move {${args}}`,
			`execute if score #ova mapcraft.state matches 3 run tp @s ${onum(k.x)} ${onum(k.y - EYE_HEIGHT)} ${onum(k.z)} ${onum(k.rx, 2)} ${onum(k.ry, 2)}`,
			`execute if score #ova mapcraft.state matches 4 run function mapcraft:cutscene/play_from {id:${c.id},t:${tk}}`,
		].join("\n") + "\n";
	});
	const colors = [0x33aaff, 0x66cc66, 0xcc66ff, 0xffff55];
	c.actors.forEach((actor, i) => {
		const keys = prepare(actor.keys);
		keys.forEach((k, j) => {
			if (j) lines.push(bar([keys[j - 1].x, keys[j - 1].y, keys[j - 1].z], [k.x, k.y, k.z], colors[i % colors.length]));
			if (!j) lines.push(`function mapcraft_editor:overlay/spawn/label {x:${onum(k.x)},y:${onum(k.y + 0.5)},z:${onum(k.z)},text:${JSON.stringify(actor.name)},tag:"${tag}",kind:"cutscene",id:${c.id}}`);
		});
	});
	editor[`${overlay}/${c.id}.mcfunction`] = lines.join('\n') + '\n';
	tick.push(`execute positioned ${onum(ks[0].x)} ${onum(ks[0].y)} ${onum(ks[0].z)} if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=${tag},distance=..64] run function mapcraft_editor_data:overlay/cutscene/${c.id}`);
}
