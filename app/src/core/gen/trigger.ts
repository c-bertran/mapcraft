import type { MapData } from '../mapFile.ts';

const base = 'data/mapcraft-data/function/trigger';

export function generate(map: MapData): { datapack: Record<string, string> } {
	const files: Record<string, string> = {};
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
		execute.push(`execute if score @s MC_Trigger matches ${t.id}${t.onlyOnce ? ` unless entity @s[tag=Trigger${t.id}]` : ''} run ${call}/${t.onlyOnce ? 'execute_only_once' : 'execute'}`);
	}
	files[`${base}/detect.mcfunction`] = detect.join('\n') + '\n';
	files[`${base}/execute.mcfunction`] = execute.join('\n') + '\n';
	return { datapack: files };
}
