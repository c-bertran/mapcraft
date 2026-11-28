import type { MapData } from '../mapFile.ts';
import { segment } from './geometry.ts';
import type { Vec3 } from './geometry.ts';

const base = 'data/mapcraft-data/function/cutscene';
const overlay = 'data/mapcraft_editor_data/function/overlay/cutscene';
const COLOR_PATH = 0xff8800; // orange
const COLOR_DIR = 0xffffff; // white
// always a decimal point: summon/tp/positioned shift integer X/Z by +0.5
const onum = (n: number) => { const s = String(Number(n.toFixed(4)) + 0); return s.includes('.') ? s : `${s}.0`; };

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
const curveOf = (transition: string): Curve | undefined => curves[transition.replace(/_/g, '-')];

// Per-tick deltas (ticks + 1 entries, sum = distance); linear is one constant delta.
function steps(distance: number, ticks: number, curve?: Curve): number[] {
	if (!curve) return [distance / ticks];
	const out: number[] = [];
	let total = 0;
	for (let i = 0; i < ticks; i++) {
		const d = distance * (curve((i + 1) / ticks) - curve(i / ticks));
		out.push(d);
		total += d;
	}
	out.push(distance - total);
	return out;
}

// Plain decimal only: Brigadier does not read exponents.
const rel = (n: number) => `~${Number(n.toFixed(6))}`;

export function generate(map: MapData): { datapack: Record<string, string>; editor: Record<string, string> } {
	const editor: Record<string, string> = {};
	const otick: string[] = [];
	const files: Record<string, string> = {};
	const launch: string[] = [];
	for (const c of [...map.cutscenes].sort((a, b) => a.id - b.id)) {
		const pts = c.points;
		if (pts.length) drawOverlay(c.id, pts, editor, otick);
		if (pts.length < 2) continue; // v1: "cutscene need two points"
		const dir = `${base}/${c.id}`;
		const fn = `function mapcraft-data:cutscene/${c.id}`;
		const tag = `Cutscene_${c.id}`;
		const max = c.duration * 20;
		const pos = `${pts[0].x} ${pts[0].y} ${pts[0].z}`;
		const rot = `${pts[0].rx} ${pts[0].ry}`;
		const camSel = (extra = '') => `@e[tag=${tag},tag=Cutscene,tag=Camera${extra},sort=nearest,limit=1]`;
		const cam = camSel();
		const debugCam = camSel(',tag=DebugCutscene');
		const camFar = `@e[tag=${tag},tag=Cutscene,tag=Camera,sort=nearest,limit=1,distance=1..]`;
		const spectate = `spectate ${cam} @s`;
		const origin = c.position === 0; // 0 = back to where the player was, 1 = stay at the last point
		const at0 = 'execute if score @s MC_Cutscene matches 0';
		const atEnd = `execute if score @s MC_Cutscene matches ${max}..`;
		const label = `CustomNameVisible:1b,CustomName:${JSON.stringify(c.name)}`;
		const save = origin ? [
			'# Save data',
			...[['X', 'Pos[0]'], ['Y', 'Pos[1]'], ['Z', 'Pos[2]'], ['Rx', 'Rotation[0]'], ['Ry', 'Rotation[1]']].map(([n, path]) =>
				`${at0} if entity @s[tag=!Debug] positioned as @s store result score @s MC_CutsceneSave${n} run data get entity @s ${path}`),
		] : [];
		const load = origin ? [
			...['X', 'Y', 'Z', 'Rx', 'Ry'].map((n) => `${atEnd} if entity @s[tag=!Debug] run scoreboard players operation @s MC_Player${n} = @s MC_CutsceneSave${n}`),
			`${atEnd} if entity @s[tag=!Debug] run function mapcraft:built_in/instant_tp/main`,
		] : [];
		const modes = ['survival', 'creative', 'adventure', 'spectator'];

		// Camera movement
		const camEntity: string[] = [];
		const camPlayer: string[] = [];
		let current = 0, old = 0;
		pts.slice(0, -1).forEach((p, i) => {
			const n = pts[i + 1];
			const ticks = Math.round(p.duration * 20);
			if (ticks <= 0) return;
			current += ticks;
			const curve = curveOf(p.transition);
			const d = [[n.x, p.x], [n.y, p.y], [n.z, p.z], [n.rx, p.rx], [n.ry, p.ry]].map(([to, from]) => steps(to - from, ticks, curve));
			camEntity.push(`# Point ${i}`);
			camPlayer.push(`# Point ${i}`);
			for (let t = old; t <= current; t++) {
				const k = t - old;
				const when = curve ? `${t}` : `${i === 0 ? '' : old}..${current}`;
				const tp = d.map((a) => rel(a[curve ? k : 0])).join(' ');
				camEntity.push(`execute if score @s MC_Cutscene matches ${when} run tp @s ${tp}`);
				camPlayer.push(`execute if score @s MC_Cutscene matches ${when} run tp @e[tag=Camera,sort=nearest] ${tp}`);
				if (!curve) break; // linear: one range line
			}
			old = current + 1;
		});

		const entity = [
			'# Core', ...save,
			`${at0} run tp @s[tag=${tag},tag=Cutscene,tag=!Debug] ${pos} ${rot}`,
			`${at0} unless entity @e[sort=nearest,tag=Cutscene,tag=Camera] run function mapcraft:built_in/cutscene/summon_camera`,
			`${at0} run tag @e[tag=Cutscene,tag=Camera,sort=nearest,limit=1] add ${tag}`,
			`${at0} run tp ${cam} ${pos} ${rot}`,
			`${at0} if entity @s[tag=Debug] run data merge entity ${debugCam} {${label}}`,
			'# Init',
			`${at0} if entity @s[tag=!Debug] run ${fn}/start`,
			`execute if entity @s[tag=Debug] positioned as ${debugCam} run particle minecraft:happy_villager ~ ~0.6 ~ 0 0 0 0 0 force`,
			`execute if score @s MC_Cutscene matches 0.. if entity @s[tag=${tag},tag=!Debug] run kill ${debugCam}`,
			'# Cutscene',
			`execute if score @s MC_Cutscene matches 1..${max} run ${fn}/camera_entity`,
			`execute if score @s MC_Cutscene matches 1..${max} if entity @s[tag=!Debug] run ${fn}/during`,
			'scoreboard players add @s MC_Cutscene 1',
			'# End',
			`${atEnd} if entity @s[tag=${tag},tag=!Debug] run tag @s remove ${tag}`,
			`${atEnd} run kill ${cam}`,
			...load,
			`${atEnd} if entity @s[tag=!Debug] run ${fn}/end`,
			`${atEnd} run scoreboard players set @s MC_Cutscene 0`,
		];

		// The game mode is parked in a tag: the default pack has no objective/function for it.
		const player = [
			'# Core', ...save,
			...modes.map((m) => `${at0} if entity @s[tag=!Debug,gamemode=${m}] run tag @s add CutsceneGm_${m}`),
			`${at0} run tp @s[tag=${tag},tag=Cutscene,tag=!Debug] ~ ~ ~ ~ ~`,
			`${at0} unless entity @e[sort=nearest,tag=Cutscene,tag=Camera] run function mapcraft:built_in/cutscene/summon_camera`,
			`${at0} run tag @e[tag=Cutscene,tag=Camera,sort=nearest,limit=1] add ${tag}`,
			`${at0} run tp ${cam} ~ ~ ~ ~ ~`,
			`${at0} if entity @s[tag=Debug] run data merge entity ${debugCam} {${label}}`,
			'# Init',
			`${at0} if entity @s[tag=!Debug] run gamemode spectator @s`,
			`${at0} if entity @s[tag=!Debug] run ${spectate}`,
			`${at0} if entity @s[tag=!Debug] run ${fn}/start`,
			`execute if entity @s[tag=Debug] positioned as ${debugCam} run particle minecraft:happy_villager ~ ~0.6 ~ 0 0 0 0 0 force`,
			`execute if score @s MC_Cutscene matches 0.. if entity @s[tag=${tag},tag=!Debug] run kill ${debugCam}`,
			'# Cutscene',
			`execute if entity @s[tag=${tag},tag=!Debug] if score @s MC_Cutscene matches ..${max} if entity ${camFar} run ${spectate}`,
			'scoreboard players add @s MC_Cutscene 1',
			`execute if score @s MC_Cutscene matches 1..${max} if entity @s[tag=!Debug] run ${fn}/during`,
			`execute if score @s MC_Cutscene matches 1..${max} at ${cam} run ${fn}/camera_player`,
			'# End',
			`execute if score @s[tag=${tag},tag=!Debug] MC_Cutscene matches ..${max} if entity ${camFar} run ${spectate}`,
			`${atEnd} run kill ${cam}`,
			...load,
			...modes.flatMap((m) => [
				`${atEnd} if entity @s[tag=!Debug,tag=CutsceneGm_${m}] run gamemode ${m} @s`,
				`${atEnd} run tag @s remove CutsceneGm_${m}`,
			]),
			`${atEnd} if entity @s[tag=${tag},tag=!Debug] run tag @s remove ${tag}`,
			`${atEnd} if entity @s[tag=!Debug] run ${fn}/end`,
			`${atEnd} run scoreboard players set @s MC_Cutscene 0`,
		];

		files[`${dir}/main.mcfunction`] = [
			`execute if entity @s[type=minecraft:player] positioned ${pos} rotated ${rot} run ${fn}/player`,
			`execute unless entity @s[type=minecraft:player] run ${fn}/entity`,
		].join('\n') + '\n';
		files[`${dir}/entity.mcfunction`] = entity.join('\n') + '\n';
		files[`${dir}/player.mcfunction`] = player.join('\n') + '\n';
		files[`${dir}/camera_entity.mcfunction`] = camEntity.join('\n') + '\n';
		files[`${dir}/camera_player.mcfunction`] = camPlayer.join('\n') + '\n';
		for (const k of ['start', 'during', 'end']) files[`${dir}/${k}.mcfunction`] = `# ${tag} ${k}\n`; // user-edited
		launch.push(`execute if entity @s[tag=Cutscene,tag=${tag}] run ${fn}/main`);
	}
	files[`${base}/start.mcfunction`] = launch.map((l) => l + '\n').join('');
	editor[`${overlay}/tick.mcfunction`] = otick.length ? otick.join('\n') + '\n' : '# no cutscenes\n';
	return { datapack: files, editor };
}

// rx = yaw, ry = pitch (they feed `tp ... <rx> <ry>`); duration is in seconds (ticks = duration * 20).
function drawOverlay(id: number, pts: MapData['cutscenes'][number]['points'], editor: Record<string, string>, tick: string[]) {
	const tag = `mapcraft.ov.cutscene.${id}`;
	const bar = (a: Vec3, b: Vec3, color: number) => {
		const { pos, scale, quat } = segment(a, b);
		return `function mapcraft_editor:overlay/spawn/bar {x:${onum(pos[0])},y:${onum(pos[1])},z:${onum(pos[2])},sx:${onum(scale[0])},sy:${onum(scale[1])},sz:${onum(scale[2])},qx:${onum(quat[0])},qy:${onum(quat[1])},qz:${onum(quat[2])},qw:${onum(quat[3])},color:${color},tag:"${tag}"}`;
	};
	const lines: string[] = [];
	pts.forEach((p, i) => {
		const a: Vec3 = [p.x, p.y, p.z];
		if (i > 0) lines.push(bar([pts[i - 1].x, pts[i - 1].y, pts[i - 1].z], a, COLOR_PATH));
		const yaw = p.rx * Math.PI / 180, pitch = p.ry * Math.PI / 180; // look dir: yaw 0 = +Z, pitch + = down
		lines.push(bar(a, [p.x - Math.sin(yaw) * Math.cos(pitch), p.y - Math.sin(pitch), p.z + Math.cos(yaw) * Math.cos(pitch)], COLOR_DIR));
		lines.push(`function mapcraft_editor:overlay/spawn/label {x:${onum(p.x)},y:${onum(p.y + 0.5)},z:${onum(p.z)},text:"${i + 1} · ${Number(p.duration.toFixed(4))} s",tag:"${tag}",kind:"cutscene",id:${id}}`);
	});
	editor[`${overlay}/${id}.mcfunction`] = lines.join('\n') + '\n';
	tick.push(`execute positioned ${onum(pts[0].x)} ${onum(pts[0].y)} ${onum(pts[0].z)} if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=${tag},distance=..64] run function mapcraft_editor_data:overlay/cutscene/${id}`);
}
