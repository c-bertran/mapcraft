import { EYE_HEIGHT, type MapData } from '../mapFile.ts';
import { segment } from './geometry.ts';
import type { Vec3 } from './geometry.ts';

// The runtime player (datapack mapcraft:built_in/cutscene) only applies what this computes: one absolute
// camera pose per tick, stored as frames, plus small per-cutscene functions it calls by name.
type Cutscene = MapData['cutscenes'][number];
type Key = Cutscene['keys'][number];
export type Pose = [x: number, y: number, z: number, yaw: number, pitch: number];

const TPS = 20;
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
const curveOf = (transition: string): Curve => curves[transition.replace(/_/g, '-')] ?? linear;

const wrap180 = (d: number) => ((d + 180) % 360 + 360) % 360 - 180;

/** Keys by time, each yaw moved by whole turns so the camera turns the short way to it. */
export function prepare(keys: Key[]): Key[] {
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

const fmt = (p: Pose) => `${onum(p[0])} ${onum(p[1])} ${onum(p[2])} ${onum(p[3], 2)} ${onum(p[4], 2)}`;

/** One pose per tick, from tick 0 to the tick of the last key. */
export function frames(c: Cutscene): Pose[] {
	const ks = prepare(c.keys);
	const n = Math.round(ks[ks.length - 1].t * TPS);
	return Array.from({ length: n + 1 }, (_, f) => sample(ks, f / TPS, c.smooth));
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
	for (const c of [...map.cutscenes].sort((a, b) => a.id - b.id)) {
		if (!c.keys.length) continue; // no init: mapcraft:cutscene/play fails
		drawOverlay(c, editor, otick);
		const dir = `${base}/${c.id}`;
		const fr = frames(c);
		const first = fr[0];
		files[`${dir}/init.mcfunction`] = [
			`data modify storage mapcraft:cutscene frames.c${c.id} set value [${fr.map((p) => `{p:"${fmt(p)}"}`).join(',')}]`,
			`scoreboard players set @s MC_CutsceneLen ${fr.length - 1}`,
			'tag @s add mapcraft.cutscene.ok',
		].join('\n') + '\n';
		files[`${dir}/ready.mcfunction`] = [
			`execute if loaded ${first.slice(0, 3).map(Math.floor).join(' ')} run scoreboard players set @s MC_CutsceneTick 0`,
			`execute if score @s MC_CutsceneTick matches 0 run tp @s ${fmt(first)}`,
		].join('\n') + '\n';
		files[`${dir}/goto.mcfunction`] = `tp @s ${fmt(first)}\n`;
		files[`${dir}/leave.mcfunction`] = leave(c) + '\n';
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
	const ks = prepare(c.keys);
	const lines: string[] = [];
	ks.forEach((k, i) => {
		const a: Vec3 = [k.x, k.y, k.z];
		if (i > 0) {
			const prev = ks[i - 1];
			const cuts = c.smooth ? 8 : 1;
			for (let s = 0; s < cuts; s++) {
				const p = (j: number): Vec3 => c.smooth ? sample(ks, prev.t + (k.t - prev.t) * j / cuts, true).slice(0, 3) as Vec3 : (j ? a : [prev.x, prev.y, prev.z]);
				lines.push(bar(p(s), p(s + 1), COLOR_PATH));
			}
		}
		const yaw = k.rx * Math.PI / 180, pitch = k.ry * Math.PI / 180; // look dir: yaw 0 = +Z, pitch + = down
		lines.push(bar(a, [k.x - Math.sin(yaw) * Math.cos(pitch), k.y - Math.sin(pitch), k.z + Math.cos(yaw) * Math.cos(pitch)], COLOR_DIR));
		lines.push(`function mapcraft_editor:overlay/spawn/label {x:${onum(k.x)},y:${onum(k.y + 0.5)},z:${onum(k.z)},text:"${i + 1} · ${Number(k.t.toFixed(2))} s",tag:"${tag}",kind:"cutscene",id:${c.id}}`);
	});
	editor[`${overlay}/${c.id}.mcfunction`] = lines.join('\n') + '\n';
	tick.push(`execute positioned ${onum(ks[0].x)} ${onum(ks[0].y)} ${onum(ks[0].z)} if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=${tag},distance=..64] run function mapcraft_editor_data:overlay/cutscene/${c.id}`);
}
