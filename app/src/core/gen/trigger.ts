import type { MapData } from '../mapFile.ts';
import { boxEdges } from './geometry.ts';

const base = 'data/mapcraft-data/function/trigger';

const overlay = 'data/mapcraft_editor_data/function/overlay/trigger';
export const COLOR_REPEATABLE = 0x55ccff; // light blue
export const COLOR_ONCE = 0xffaa00; // gold

// no exponent for our ranges; +0 turns -0 into 0; always a decimal point, since summon/tp/positioned shift integer X/Z by +0.5
const num = (n: number) => { const s = String(Number(n.toFixed(4)) + 0); return s.includes('.') ? s : `${s}.0`; };

export function generate(map: MapData): { datapack: Record<string, string>; editor: Record<string, string> } {
	const files: Record<string, string> = {};
	const editor: Record<string, string> = {};
	const tick: string[] = [];
	const detect: string[] = [];
	const execute: string[] = [];
	for (const t of [...map.triggers].sort((a, b) => a.id - b.id)) {
		const dir = `${base}/${t.id}`;
		const call = `function mapcraft-data:trigger/${t.id}`;
		files[`${dir}/detect.mcfunction`] = `execute if entity @s[x=${t.x1},y=${t.y1},z=${t.z1},dx=${t.x2 - t.x1},dy=${t.y2 - t.y1},dz=${t.z2 - t.z1}] run scoreboard players set @s MC_Trigger ${t.id}\n`;
		files[`${dir}/execute.mcfunction`] = `# Trigger ${t.id}\n`; // user-edited: the writer never overwrites it
		detect.push(`${call}/detect`);
		if (t.onlyOnce) {
			files[`${dir}/reset.mcfunction`] = `tag @s remove Trigger${t.id}\n`;
			files[`${dir}/execute_only_once.mcfunction`] = `tag @s add Trigger${t.id}\n${call}/execute\n`;
		}
		const tag = `mapcraft.ov.trigger.${t.id}`;
		const cx = (Math.min(t.x1, t.x2) + Math.max(t.x1, t.x2) + 1) / 2;
		const cy = (Math.min(t.y1, t.y2) + Math.max(t.y1, t.y2) + 1) / 2;
		const cz = (Math.min(t.z1, t.z2) + Math.max(t.z1, t.z2) + 1) / 2;
		tick.push(`execute positioned ${num(cx)} ${num(cy)} ${num(cz)} if entity @a[tag=mapcraft.editing,tag=!mapcraft.overlay.off,distance=..24] unless entity @e[tag=${tag},distance=..64] run function mapcraft_editor_data:overlay/trigger/${t.id}`);
		const color = t.onlyOnce ? COLOR_ONCE : COLOR_REPEATABLE;
		const lines = boxEdges(t.x1, t.y1, t.z1, t.x2, t.y2, t.z2).map(({ pos, scale }) =>
			`function mapcraft_editor:overlay/spawn/bar {x:${num(pos[0])},y:${num(pos[1])},z:${num(pos[2])},sx:${num(scale[0])},sy:${num(scale[1])},sz:${num(scale[2])},qx:0,qy:0,qz:0,qw:1,color:${color},tag:"${tag}"}`);
		const name = t.name.replace(/["\\\r\n]/g, ' ').trim();
		const top = Math.max(t.y1, t.y2) + 1;
		lines.push(`function mapcraft_editor:overlay/spawn/label {x:${num(cx)},y:${num(top + 0.5)},z:${num(cz)},text:"${name} · #${t.id} · ${t.onlyOnce ? 'once' : 'repeatable'}",tag:"${tag}",kind:"trigger",id:${t.id}}`);
		editor[`${overlay}/${t.id}.mcfunction`] = lines.join('\n') + '\n';
		const code = 100000 + t.id * 10; // MC_Gui code of the dialog buttons: + action (1 once on, 2 once off, 3 edit zone, 4 teleport, 5 delete)
		editor[`${overlay}/${t.id}_dialog.mcfunction`] = `function mapcraft_editor:overlay/dialog/trigger {id:${t.id},name:"${name}",once:"${t.onlyOnce ? 'on' : 'off'}",c1:${code + 1},c2:${code + 2},c3:${code + 3},c4:${code + 4},c5:${code + 5}}\n`;
		editor[`${overlay}/${t.id}_edit.mcfunction`] = `function mapcraft_editor:overlay/dialog/trigger_edit {id:${t.id},x1:${t.x1},y1:${t.y1},z1:${t.z1},x2:${t.x2},y2:${t.y2},z2:${t.z2}}
`;
		editor[`${overlay}/${t.id}_tp.mcfunction`] = `tp @s ${num(cx)} ${Math.min(t.y1, t.y2)} ${num(cz)}\n`;
		execute.push(`execute if score @s MC_Trigger matches ${t.id}${t.onlyOnce ? ` unless entity @s[tag=Trigger${t.id}]` : ''} run ${call}/${t.onlyOnce ? 'execute_only_once' : 'execute'}`);
	}
	files[`${base}/detect.mcfunction`] = detect.join('\n') + '\n';
	files[`${base}/execute.mcfunction`] = execute.join('\n') + '\n';
	editor[`${overlay}/tick.mcfunction`] = tick.length ? tick.join('\n') + '\n' : '# no triggers\n';
	return { datapack: files, editor };
}
