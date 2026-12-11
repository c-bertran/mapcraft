import type { MapData } from '../mapFile.ts';
import { boxEdges } from './geometry.ts';
import { initial } from './initial.ts';
import { say, self, trace, txt } from './trace.ts';

const base = 'data/mapcraft-data/function/zone';
const overlay = 'data/mapcraft_editor_data/function/overlay/zone';
export const COLOR_ENABLED = 0x55ccff; // light blue
export const COLOR_DISABLED = 0xffaa00; // gold

// Entities Mapcraft owns or that never match a dx volume: "every entity" leaves them out.
const TECHNICAL = ['player', 'marker', 'block_display', 'item_display', 'text_display', 'interaction', 'area_effect_cloud'];

// no exponent for our ranges; +0 turns -0 into 0; always a decimal point, since summon/tp/positioned shift integer X/Z by +0.5
const num = (n: number) => { const s = String(Number(n.toFixed(4)) + 0); return s.includes('.') ? s : `${s}.0`; };
const lines = (l: string[]) => l.join('\n') + '\n';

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
		const boxes = z.boxes.map((b) => ({
			x: Math.min(b.x1, b.x2), y: Math.min(b.y1, b.y2), z: Math.min(b.z1, b.z2),
			dx: Math.abs(b.x2 - b.x1), dy: Math.abs(b.y2 - b.y1), dz: Math.abs(b.z2 - b.z1),
		}));
		const label = txt(`zone ${z.id} "${z.name}"`, 'aqua');
		const sel = (b: typeof boxes[number]) => `x=${b.x},y=${b.y},z=${b.z},dx=${b.dx},dy=${b.dy},dz=${b.dz}`;

		// bounding box: centre and the radius of the sphere around it, +2 for the player's hitbox
		const lo = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y)), Math.min(...boxes.map((b) => b.z))];
		const hi = [Math.max(...boxes.map((b) => b.x + b.dx + 1)), Math.max(...boxes.map((b) => b.y + b.dy + 1)), Math.max(...boxes.map((b) => b.z + b.dz + 1))];
		const radius = Math.ceil(Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 2);
		const centre = lo.map((l, i) => num((l + hi[i]) / 2)).join(' ');
		tick.push(`execute if entity @s[tag=${zt}] run function ${fn}/test`,
			`execute unless entity @s[tag=${zt}] positioned ${centre} if entity @s[distance=..${radius}] run function ${fn}/test`);

		const test = [`execute if score ${off} matches 1 run return run execute if entity @s[tag=${zt}] run function ${fn}/exit`];
		for (const b of boxes) test.push(z.detect === 'feet'
			? `execute if score @s MC_PlayerX matches ${b.x}..${b.x + b.dx} if score @s MC_PlayerY matches ${b.y}..${b.y + b.dy} if score @s MC_PlayerZ matches ${b.z}..${b.z + b.dz} run tag @s add mc.zn`
			: `execute if entity @s[${sel(b)}] run tag @s add mc.zn`);
		test.push(`execute if entity @s[tag=mc.zn,tag=!${zt}] run function ${fn}/enter`,
			`execute if entity @s[tag=!mc.zn,tag=${zt}] run function ${fn}/exit`,
			`execute if entity @s[tag=mc.zn,tag=${zt}] run function ${tagFn}/inside`,
			'tag @s remove mc.zn');
		files[`${dir}/test.mcfunction`] = lines(test);
		// occupied: nobody (living) was inside before this player, fired before its enter; empty: the last one left, after its exit
		files[`${dir}/enter.mcfunction`] = lines([trace([label, txt(': '), self, txt(' enters')]), `execute store success score #first MC_Zone unless entity @e[tag=${zt}]`,
			`tag @s add ${zt}`, `execute if score #first MC_Zone matches 1 run function ${tagFn}/occupied`, `function ${tagFn}/enter`]);
		files[`${dir}/exit.mcfunction`] = lines([trace([label, txt(': '), self, txt(' leaves')]), `tag @s remove ${zt}`, `function ${tagFn}/exit`,
			`execute unless entity @e[tag=${zt}] run function ${tagFn}/empty`]);

		const disable = [trace([label, txt(' disabled')]), `scoreboard players set ${off} 1`, `execute as @a[tag=${zt}] at @s run function ${fn}/exit`];
		init.push(...initial(`#off${z.id}`, `#init${z.id}`, 'MC_Zone', z.enabled ? 0 : 1));

		if (z.entities) {
			const ez = `mc.ze.${z.id}`;
			files[`${dir}/entity_enter.mcfunction`] = lines([trace([label, txt(': entity '), self, txt(' enters')]), `tag @s add ${ez}`, `function ${tagFn}/entity_enter`]);
			files[`${dir}/entity_exit.mcfunction`] = lines([trace([label, txt(': entity '), self, txt(' leaves')]), `tag @s remove ${ez}`, 'tag @s remove mc.zn', `function ${tagFn}/entity_exit`]);
			disable.push(`execute as @e[tag=${ez}] at @s run function ${fn}/entity_exit`);
			// the user's tag and types go into a selector: ids and tags are checked by the schema
			const extra = z.entities.tag === undefined ? '' : `,tag=${z.entities.tag}`;
			const filters = z.entities.types.length
				? z.entities.types.map((t) => `type=${t}`)
				: [[...TECHNICAL.map((t) => `type=!${t}`), 'tag=!mapcraft.cutscene.actor'].join(',')];
			// exit first: tag the members, clear those still inside a box, the rest left
			const t = [`execute if score ${off} matches 1 run return 0`, `tag @e[tag=${ez}] add mc.zn`];
			for (const b of boxes) t.push(`execute positioned ${b.x} ${b.y} ${b.z} as @e[dx=${b.dx},dy=${b.dy},dz=${b.dz},tag=${ez}] run tag @s remove mc.zn`);
			t.push(`execute as @e[tag=mc.zn] at @s run function ${fn}/entity_exit`);
			for (const b of boxes) for (const f of filters) t.push(`execute positioned ${b.x} ${b.y} ${b.z} as @e[dx=${b.dx},dy=${b.dy},dz=${b.dz},${f}${extra},tag=!${ez}] at @s run function ${fn}/entity_enter`);
			files[`${dir}/track.mcfunction`] = lines(t);
			track.push(`function ${fn}/track`);
		}
		files[`${dir}/enable.mcfunction`] = lines([trace([label, txt(' enabled')]), `scoreboard players set ${off} 0`]);
		const where = boxes.map((b) => `${b.x} ${b.y} ${b.z} → ${b.x + b.dx} ${b.y + b.dy} ${b.z + b.dz}`).join(', ');
		debug.push(say([label, txt(`: ${where}, detect ${z.detect}, `), txt('disabled', 'red')], `if score ${off} matches 1`),
			say([label, txt(`: ${where}, detect ${z.detect}, `), txt('enabled', 'green')], `unless score ${off} matches 1`),
			say([label, txt(': inside now: '), { selector: `@a[tag=${zt}]` }], `if entity @a[tag=${zt}]`));
		files[`${dir}/disable.mcfunction`] = lines(disable);

		// editor overlay: the first box and the label under tag `zone.<id>`, each other box under its own tag, so a far box redraws alone
		const color = z.enabled ? COLOR_ENABLED : COLOR_DISABLED;
		const name = z.name.replace(/["\\\r\n]/g, ' ').trim();
		const first = z.boxes[0];
		z.boxes.forEach((b, i) => {
			const tag = `mapcraft.ov.zone.${z.id}${i ? `.${i}` : ''}`;
			const cx = (Math.min(b.x1, b.x2) + Math.max(b.x1, b.x2) + 1) / 2;
			const cy = (Math.min(b.y1, b.y2) + Math.max(b.y1, b.y2) + 1) / 2;
			const cz = (Math.min(b.z1, b.z2) + Math.max(b.z1, b.z2) + 1) / 2;
			const file = i ? `${z.id}_b${i}` : String(z.id);
			ovTick.push(`execute positioned ${num(cx)} ${num(cy)} ${num(cz)} if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=${tag},distance=..64] run function mapcraft_editor_data:overlay/zone/${file}`);
			const out = boxEdges(b.x1, b.y1, b.z1, b.x2, b.y2, b.z2).map(({ pos, scale }) =>
				`function mapcraft_editor:overlay/spawn/bar {x:${num(pos[0])},y:${num(pos[1])},z:${num(pos[2])},sx:${num(scale[0])},sy:${num(scale[1])},sz:${num(scale[2])},qx:0,qy:0,qz:0,qw:1,color:${color},tag:"${tag}"}`);
			if (!i) out.push(`function mapcraft_editor:overlay/spawn/label {x:${num(cx)},y:${num(Math.max(b.y1, b.y2) + 1.5)},z:${num(cz)},text:"${name} · #${z.id} · ${z.enabled ? 'enabled' : 'disabled'}",tag:"${tag}",kind:"zone",id:${z.id}}`);
			editor[`${overlay}/${file}.mcfunction`] = lines(out);
		});
		const cx = (Math.min(first.x1, first.x2) + Math.max(first.x1, first.x2) + 1) / 2;
		const cz = (Math.min(first.z1, first.z2) + Math.max(first.z1, first.z2) + 1) / 2;
		const code = 100000 + z.id * 10; // MC_Gui code of the dialog buttons: + action (1 enable, 2 disable, 3 edit box 1, 4 teleport, 5 delete, 7 add a box, 8 open in Mapcraft; 6 is the confirmed delete)
		editor[`${overlay}/${z.id}_dialog.mcfunction`] = `function mapcraft_editor:overlay/dialog/zone {id:${z.id},name:"${name}",enabled:"${z.enabled ? 'on' : 'off'}",c1:${code + 1},c2:${code + 2},c3:${code + 3},c4:${code + 4},c5:${code + 5},c7:${code + 7},c8:${code + 8}}\n`;
		editor[`${overlay}/${z.id}_edit.mcfunction`] = `function mapcraft_editor:overlay/dialog/zone_edit {id:${z.id},x1:${first.x1},y1:${first.y1},z1:${first.z1},x2:${first.x2},y2:${first.y2},z2:${first.z2}}\n`;
		editor[`${overlay}/${z.id}_tp.mcfunction`] = `tp @s ${num(cx)} ${Math.min(first.y1, first.y2)} ${num(cz)}\n`;
	}
	files[`${base}/tick.mcfunction`] = tick.length ? lines(tick) : '# no zones\n';
	files[`${base}/init.mcfunction`] = init.length ? lines(init) : '# no zones\n';
	files[`${base}/entities.mcfunction`] = track.length ? lines(track) : '# no zone tracks entities\n';
	files[`${base}/debug.mcfunction`] = lines(debug.length ? debug : [say([txt('The map has no zone.')])]);
	editor[`${overlay}/tick.mcfunction`] = ovTick.length ? lines(ovTick) : '# no zones\n';
	return { datapack: files, editor };
}
