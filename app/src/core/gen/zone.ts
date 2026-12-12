import type { MapData } from '../mapFile.ts';
import { boxEdges } from './geometry.ts';
import { initial } from './initial.ts';
import { say, self, trace, txt } from './trace.ts';

type Zone = MapData['zones'][number];
type Box = Zone['boxes'][number];

const base = 'data/mapcraft-data/function/zone';
const overlay = 'data/mapcraft_editor_data/function/overlay/zone';
const COLOR_ENABLED = 0x55ccff;
const COLOR_DISABLED = 0xffaa00;

// Entities Mapcraft owns or that never match a dx volume: "every entity" leaves them out.
const TECHNICAL = ['player', 'marker', 'block_display', 'item_display', 'text_display', 'interaction', 'area_effect_cloud'];

// Always a decimal point: summon/tp/positioned shift integer X/Z by +0.5. `+ 0` turns -0 into 0.
const num = (n: number) => {
	const s = String(Number(n.toFixed(4)) + 0);
	return s.includes('.') ? s : `${s}.0`;
};
const lines = (l: string[]) => l.join('\n') + '\n';
const orElse = (l: string[], none: string) => (l.length ? lines(l) : none);
const mid = (a: number, b: number) => (Math.min(a, b) + Math.max(a, b) + 1) / 2;

const volume = (b: Box) => ({
	x: Math.min(b.x1, b.x2),
	y: Math.min(b.y1, b.y2),
	z: Math.min(b.z1, b.z2),
	dx: Math.abs(b.x2 - b.x1),
	dy: Math.abs(b.y2 - b.y1),
	dz: Math.abs(b.z2 - b.z1),
});

function overlayFiles(z: Zone, ovTick: string[], editor: Record<string, string>) {
	const color = z.enabled ? COLOR_ENABLED : COLOR_DISABLED;
	const name = z.name.replace(/["\\\r\n]/g, ' ').trim();
	z.boxes.forEach((b, i) => {
		const tag = `mapcraft.ov.zone.${z.id}${i ? `.${i}` : ''}`;
		const file = i ? `${z.id}_b${i}` : String(z.id);
		const [cx, cy, cz] = [mid(b.x1, b.x2), mid(b.y1, b.y2), mid(b.z1, b.z2)];
		ovTick.push(`execute positioned ${num(cx)} ${num(cy)} ${num(cz)} if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=${tag},distance=..64] run function mapcraft_editor_data:overlay/zone/${file}`);
		const out = boxEdges(b.x1, b.y1, b.z1, b.x2, b.y2, b.z2).map(({ pos, scale }) =>
			`function mapcraft_editor:overlay/spawn/bar {x:${num(pos[0])},y:${num(pos[1])},z:${num(pos[2])},sx:${num(scale[0])},sy:${num(scale[1])},sz:${num(scale[2])},qx:0,qy:0,qz:0,qw:1,color:${color},tag:"${tag}"}`);
		if (!i) out.push(`function mapcraft_editor:overlay/spawn/label {x:${num(cx)},y:${num(Math.max(b.y1, b.y2) + 1.5)},z:${num(cz)},text:"${name} · #${z.id} · ${z.enabled ? 'enabled' : 'disabled'}",tag:"${tag}",kind:"zone",id:${z.id}}`);
		editor[`${overlay}/${file}.mcfunction`] = lines(out);
	});
	const f = z.boxes[0];
	// MC_Gui code of the dialog buttons: + action (1 enable, 2 disable, 3 edit box 1, 4 teleport, 5 delete, 7 add a box, 8 open in Mapcraft; 6 is the confirmed delete)
	const code = 100000 + z.id * 10;
	const buttons = [1, 2, 3, 4, 5, 7, 8].map((n) => `c${n}:${code + n}`).join(',');
	editor[`${overlay}/${z.id}_dialog.mcfunction`] = `function mapcraft_editor:overlay/dialog/zone {id:${z.id},name:"${name}",enabled:"${z.enabled ? 'on' : 'off'}",${buttons}}\n`;
	editor[`${overlay}/${z.id}_edit.mcfunction`] = `function mapcraft_editor:overlay/dialog/zone_edit {id:${z.id},x1:${f.x1},y1:${f.y1},z1:${f.z1},x2:${f.x2},y2:${f.y2},z2:${f.z2}}\n`;
	editor[`${overlay}/${z.id}_tp.mcfunction`] = `tp @s ${num(mid(f.x1, f.x2))} ${Math.min(f.y1, f.y2)} ${num(mid(f.z1, f.z2))}\n`;
}

export function generate(map: MapData): { datapack: Record<string, string>; editor: Record<string, string> } {
	const files: Record<string, string> = {};
	const editor: Record<string, string> = {};
	const tick: string[] = [];
	const init: string[] = [];
	const track: string[] = [];
	const ovTick: string[] = [];
	const debug: string[] = [];
	for (const z of [...map.zones].sort((a, b) => a.id - b.id)) {
		const dir = `${base}/${z.id}`;
		const fn = `mapcraft-data:zone/${z.id}`;
		const tagFn = `#mapcraft-data:on/zone/${z.id}`;
		const zt = `mc.z.${z.id}`;
		const off = `#off${z.id} MC_Zone`;
		const boxes = z.boxes.map(volume);
		const label = txt(`zone ${z.id} "${z.name}"`, 'aqua');
		const log = (text: string, subject?: string) => trace([label, ...(subject ? [txt(subject), self] : []), txt(text)]);
		const write = (name: string, l: string[]) => {
			files[`${dir}/${name}.mcfunction`] = lines(l);
		};
		const at = (b: ReturnType<typeof volume>) => `positioned ${b.x} ${b.y} ${b.z} as @e[dx=${b.dx},dy=${b.dy},dz=${b.dz}`;

		// centre of the bounding box and the radius of the sphere around it, +2 for the player's hitbox
		const axes = [['x', 'dx'], ['y', 'dy'], ['z', 'dz']] as const;
		const lo = axes.map(([a]) => Math.min(...boxes.map((b) => b[a])));
		const hi = axes.map(([a, d]) => Math.max(...boxes.map((b) => b[a] + b[d] + 1)));
		const radius = Math.ceil(Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 2);
		const centre = lo.map((l, i) => num((l + hi[i]) / 2)).join(' ');
		tick.push(
			`execute if entity @s[tag=${zt}] run function ${fn}/test`,
			`execute unless entity @s[tag=${zt}] positioned ${centre} if entity @s[distance=..${radius}] run function ${fn}/test`,
		);

		const test = [`execute if score ${off} matches 1 run return run execute if entity @s[tag=${zt}] run function ${fn}/exit`];
		for (const b of boxes) {
			test.push(z.detect === 'feet'
				? `execute if score @s MC_PlayerX matches ${b.x}..${b.x + b.dx} if score @s MC_PlayerY matches ${b.y}..${b.y + b.dy} if score @s MC_PlayerZ matches ${b.z}..${b.z + b.dz} run tag @s add mc.zn`
				: `execute if entity @s[x=${b.x},y=${b.y},z=${b.z},dx=${b.dx},dy=${b.dy},dz=${b.dz}] run tag @s add mc.zn`);
		}
		test.push(
			`execute if entity @s[tag=mc.zn,tag=!${zt}] run function ${fn}/enter`,
			`execute if entity @s[tag=!mc.zn,tag=${zt}] run function ${fn}/exit`,
			`execute if entity @s[tag=mc.zn,tag=${zt}] run function ${tagFn}/inside`,
			'tag @s remove mc.zn',
		);
		write('test', test);
		// occupied: nobody (living) was inside before this player, fired before its enter; empty: the last one left, after its exit
		write('enter', [
			log(' enters', ': '),
			`execute store success score #first MC_Zone unless entity @e[tag=${zt}]`,
			`tag @s add ${zt}`,
			`execute if score #first MC_Zone matches 1 run function ${tagFn}/occupied`,
			`function ${tagFn}/enter`,
		]);
		write('exit', [
			log(' leaves', ': '),
			`tag @s remove ${zt}`,
			`function ${tagFn}/exit`,
			`execute unless entity @e[tag=${zt}] run function ${tagFn}/empty`,
		]);

		const disable = [log(' disabled'), `scoreboard players set ${off} 1`, `execute as @a[tag=${zt}] at @s run function ${fn}/exit`];
		init.push(...initial(`#off${z.id}`, `#init${z.id}`, 'MC_Zone', z.enabled ? 0 : 1));

		if (z.entities) {
			const ez = `mc.ze.${z.id}`;
			write('entity_enter', [log(' enters', ': entity '), `tag @s add ${ez}`, `function ${tagFn}/entity_enter`]);
			write('entity_exit', [log(' leaves', ': entity '), `tag @s remove ${ez}`, 'tag @s remove mc.zn', `function ${tagFn}/entity_exit`]);
			disable.push(`execute as @e[tag=${ez}] at @s run function ${fn}/entity_exit`);
			const extra = z.entities.tag === undefined ? '' : `,tag=${z.entities.tag}`;
			const filters = z.entities.types.length
				? z.entities.types.map((t) => `type=${t}`)
				: [[...TECHNICAL.map((t) => `type=!${t}`), 'tag=!mapcraft.cutscene.actor'].join(',')];
			// exit first: tag the members, clear those still inside a box, the rest left
			const t = [`execute if score ${off} matches 1 run return 0`, `tag @e[tag=${ez}] add mc.zn`];
			for (const b of boxes) t.push(`execute ${at(b)},tag=${ez}] run tag @s remove mc.zn`);
			t.push(`execute as @e[tag=mc.zn] at @s run function ${fn}/entity_exit`);
			for (const b of boxes) {
				for (const f of filters) t.push(`execute ${at(b)},${f}${extra},tag=!${ez}] at @s run function ${fn}/entity_enter`);
			}
			write('track', t);
			track.push(`function ${fn}/track`);
		}
		write('enable', [log(' enabled'), `scoreboard players set ${off} 0`]);
		write('disable', disable);

		const where = boxes.map((b) => `${b.x} ${b.y} ${b.z} → ${b.x + b.dx} ${b.y + b.dy} ${b.z + b.dz}`).join(', ');
		const state = (color: string, word: string, cond: string) => say([label, txt(`: ${where}, detect ${z.detect}, `), txt(word, color)], `${cond} score ${off} matches 1`);
		debug.push(
			state('red', 'disabled', 'if'),
			state('green', 'enabled', 'unless'),
			say([label, txt(': inside now: '), { selector: `@a[tag=${zt}]` }], `if entity @a[tag=${zt}]`),
		);
		overlayFiles(z, ovTick, editor);
	}
	files[`${base}/tick.mcfunction`] = orElse(tick, '# no zones\n');
	files[`${base}/init.mcfunction`] = orElse(init, '# no zones\n');
	files[`${base}/entities.mcfunction`] = orElse(track, '# no zone tracks entities\n');
	files[`${base}/debug.mcfunction`] = lines(debug.length ? debug : [say([txt('The map has no zone.')])]);
	editor[`${overlay}/tick.mcfunction`] = orElse(ovTick, '# no zones\n');
	return { datapack: files, editor };
}
