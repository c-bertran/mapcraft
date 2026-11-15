import type { MapData } from '../mapFile.ts';

const base = 'data/mapcraft-data/function/music';
type Music = MapData['music'][number];

const entry = (s: Music['sounds'][number]) => {
	const { name, ...rest } = s;
	return Object.keys(rest).length === 0 ? name : s;
};

export function generate(map: MapData): { resourcepack: Record<string, string>; datapack: Record<string, string> } {
	const sounds: Record<string, unknown> = {};
	const datapack: Record<string, string> = {};
	const execute: string[] = [];
	for (const m of [...map.music].sort((a, b) => a.id - b.id)) {
		const list = m.sounds.filter((s) => s.name.length > 0);
		sounds[m.name] = { replace: m.replace, subtitle: m.subtitle, sounds: list.map(entry) };
		const ticks = Math.ceil((m.duration ?? 0) * 20);
		datapack[`${base}/${m.id}.mcfunction`] = [
			`execute if score @s MC_MusicTime matches 1 run playsound mapcraft:${m.name} ${m.category === 'none' ? 'master' : m.category} @s ~ ~ ~`,
			...(ticks > 0 ? [
				`execute if score @s[tag=!RepeatMusic] MC_MusicTime matches ${ticks}.. run scoreboard players set @s MC_Music 0`,
				`execute if score @s MC_MusicTime matches ${ticks}.. run scoreboard players set @s MC_MusicTime -1`,
			] : []),
			'scoreboard players add @s MC_MusicTime 1',
		].join('\n') + '\n';
		execute.push(`execute if score @s MC_Music matches ${m.id} run function mapcraft-data:music/${m.id}`);
	}
	datapack[`${base}/execute.mcfunction`] = execute.join('\n') + '\n';
	return { resourcepack: { 'assets/mapcraft/sounds.json': JSON.stringify(sounds, null, 2) + '\n' }, datapack };
}
