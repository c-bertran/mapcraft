import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fixture, dir as fixtureDir } from '../../../../tests/boot/sound-fixture';
import { parseMap } from '../mapFile';
import { generate, resolveDialogue } from './sound';

const map = parseMap(JSON.stringify({
	version: 2,
	zones: [{ id: 1, name: 'village', boxes: [{ x1: 0, y1: 60, z1: 0, x2: 10, y2: 70, z2: 10 }] }, { id: 2, name: 'inn', boxes: [{ x1: 2, y1: 60, z1: 2, x2: 4, y2: 64, z2: 4 }] }],
	sounds: {
		settings: { mute_vanilla_music: true, spawn_music: 10 },
		events: [
			{ id: 1, path: 'music/village', kind: 'music', subtitle: 'Village theme', intro: 'music/intro', length: 60, variants: [{ file: 'music/village', stream: true }] },
			{ id: 2, path: 'music/intro', kind: 'music', loop: false, length: 4.01, disc: { comparator: 3 }, variants: [{ file: 'music/intro' }] },
			{ id: 3, path: 'sfx/step', kind: 'sfx', range: 8, variants: [{ file: 'sfx/step_01' }, { file: 'sfx/step_02', weight: 2, pitch: 0.9 }, { event: 'minecraft:block.grass.step' }] },
			{ id: 4, path: 'voice/guard/halt', kind: 'voice', speaker: 'Guard', text: 'Halt! "Who"', length: 1.5, variants: [{ file: 'voice/guard/halt' }] },
			{ id: 5, path: 'amb/fire', kind: 'ambience', loop: false, length: 20, everywhere: true, variants: [{ file: 'amb/fire' }] },
			{ id: 6, path: 'minecraft:music.game', kind: 'music', replace: true, variants: [{ file: 'music/village' }] },
		],
		lists: [{ id: 10, name: 'Village', tracks: ['music/village', 'music/intro'], order: 'shuffle', loop: false, gap: 2 }],
		areas: [{ id: 1, zone: 2, music: 1, ambience: 5, priority: 5, now: true }, { id: 2, zone: 1, music: 10 }],
	},
}));
const f = 'data/mapcraft-data/function/sound';

describe('sound generator', () => {
	const { datapack, resourcepack } = generate(map);
	it('matches snapshot', () => expect({ datapack, resourcepack }).toMatchSnapshot());

	it('writes sounds.json with subtitle keys, bare names, ranges on files and vanilla overrides', () => {
		const own = JSON.parse(resourcepack['assets/mapcraft/sounds.json']);
		expect(own['music/village']).toEqual({ subtitle: 'subtitles.mapcraft.music.village', sounds: [{ name: 'mapcraft:music/village', stream: true }] });
		expect(own['sfx/step'].sounds).toEqual([
			{ name: 'mapcraft:sfx/step_01', attenuation_distance: 8 },
			{ name: 'mapcraft:sfx/step_02', weight: 2, pitch: 0.9, attenuation_distance: 8 },
			{ name: 'minecraft:block.grass.step', type: 'event' },
		]);
		expect(own['music/intro']).toEqual({ sounds: ['mapcraft:music/intro'] });
		const vanilla = JSON.parse(resourcepack['assets/minecraft/sounds.json']);
		expect(vanilla['music.game']).toEqual({ replace: true, sounds: ['mapcraft:music/village'] });
		expect(vanilla['music.menu']).toEqual({ replace: true, sounds: [] });
		expect(Object.keys(vanilla)).toHaveLength(32);
		expect(JSON.parse(resourcepack['assets/mapcraft_map/lang/en_us.json'])).toEqual({ 'subtitles.mapcraft.music.village': 'Village theme' });
	});

	it('writes play, emit, stop and say for each own sound', () => {
		expect(datapack[`${f}/event/sfx/step/play.mcfunction`]).toBe('playsound mapcraft:sfx/step block @s ~ ~ ~\n');
		expect(datapack[`${f}/event/sfx/step/emit.mcfunction`]).toBe('playsound mapcraft:sfx/step block @a ~ ~ ~ 1 1\n');
		expect(datapack[`${f}/event/amb/fire/emit.mcfunction`]).toBe('playsound mapcraft:amb/fire ambient @a ~ ~ ~ 1 1 1\n');
		expect(datapack[`${f}/event/sfx/step/stop.mcfunction`]).toBe('stopsound @s * mapcraft:sfx/step\n');
		expect(datapack[`${f}/event/voice/guard/halt/say.mcfunction`]).toBe('playsound mapcraft:voice/guard/halt voice @s ~ ~ ~\nscoreboard players set @s MC_SoundSayId 4\nscoreboard players set @s MC_SoundSayTime 30\nscoreboard players set @s MC_SoundSayNext 30\nfunction mapcraft-data:sound/line/4\n');
		expect(datapack[`${f}/line/4.mcfunction`]).toBe('title @s actionbar "Guard: Halt! \\"Who\\""\n');
		expect(datapack[`${f}/event/voice/guard/halt/stop.mcfunction`]).toBe('stopsound @s * mapcraft:voice/guard/halt\nexecute if score @s MC_SoundSayTime matches 1.. if score @s MC_SoundSayId matches 4 run function mapcraft:built_in/sound/say/clear\n');
		expect(Object.keys(datapack).some((p) => p.includes('minecraft'))).toBe(false);
	});

	it('plays an intro once then loops the music, and a shuffled list until its count', () => {
		expect(datapack[`${f}/music/1.mcfunction`].split('\n')[0]).toBe('execute if score @s MC_SoundMusicStep matches 2.. run scoreboard players set @s MC_SoundMusicStep 1');
		expect(datapack[`${f}/music/1/0.mcfunction`]).toBe('playsound mapcraft:music/intro music @s ~ ~ ~\nscoreboard players set @s MC_SoundMusicEnd 81\nscoreboard players set @s MC_SoundMusicTime 0\nscoreboard players set @s MC_SoundMusicTrack 0\nscoreboard players set @s MC_SoundMusicStep 1\n');
		expect(datapack[`${f}/music/2.mcfunction`].split('\n')[0]).toContain('matches 1.. run return run function mapcraft:sound/music/stop');
		const list = datapack[`${f}/music/10.mcfunction`].split('\n');
		expect(list.slice(0, 2)).toEqual(['execute if score @s MC_SoundMusicStep matches 2.. run return run function mapcraft:sound/music/stop', 'execute store result score #r MC_Sound run random value 0..1']);
		expect(datapack[`${f}/music/10/1.mcfunction`]).toContain('MC_SoundMusicEnd 121\n'); // 4.01 s + 2 s gap
		expect(datapack[`${f}/ambience/5.mcfunction`].split('\n')[0]).toBe('execute if score @s MC_SoundAmbTime matches 1.. run return run function mapcraft:sound/ambience/stop');
	});

	it('tests areas from the lowest priority so the highest wins, and writes what each one plays', () => {
		const areas = datapack[`${f}/areas.mcfunction`].split('\n');
		expect(areas[1]).toBe('execute if entity @s[tag=mc.z.1] run scoreboard players set #area MC_Sound 2');
		expect(areas[2]).toBe('execute if entity @s[tag=mc.z.2] run scoreboard players set #area MC_Sound 1');
		expect(datapack[`${f}/area/1.mcfunction`]).toBe('execute unless score @s MC_SoundMusic matches 1 unless score @s MC_SoundMusicNext matches 1 run function mapcraft:sound/music/play {id:1}\nexecute unless score @s MC_SoundAmb matches 5 run function mapcraft:sound/ambience/play {id:5}\n');
		expect(datapack[`${f}/area/2.mcfunction`]).toContain('function mapcraft:sound/music/queue {id:10}\nfunction mapcraft:sound/ambience/stop\n');
		expect(datapack[`${f}/area/0.mcfunction`]).toContain('function mapcraft:sound/music/queue {id:10}');
		const silent = generate({ ...map, sounds: { ...map.sounds, settings: { mute_vanilla_music: false } } });
		expect(silent.datapack[`${f}/area/0.mcfunction`].split('\n')[0]).toBe('execute if score @s MC_SoundMusic matches 1.. run scoreboard players set @s MC_SoundMusicNext -1');
		expect(Object.keys(JSON.parse(silent.resourcepack['assets/minecraft/sounds.json']))).toEqual(['music.game']);
	});

	it('resolves a voice line from its sound and keeps a silent line', () => {
		expect(resolveDialogue(map.sounds, { id: 1, t: 2, voice: 'voice/guard/halt', display: 'subtitle' })).toEqual({ id: 1, t: 2, voice: 'voice/guard/halt', speaker: 'Guard', text: 'Halt! "Who"', duration: 1.5, display: 'subtitle' });
		expect(resolveDialogue(map.sounds, { id: 2, t: 0, text: 'hm', duration: 1, display: 'chat' })).toMatchObject({ text: 'hm', duration: 1 });
	});

	it('writes a jukebox song and a give function for a disc', () => {
		expect(JSON.parse(datapack['data/mapcraft-data/jukebox_song/music/intro.json'])).toEqual({ sound_event: { sound_id: 'mapcraft:music/intro' }, description: { text: 'music/intro' }, length_in_seconds: 4.01, comparator_output: 3 });
		expect(datapack[`${f}/disc/music/intro/give.mcfunction`]).toBe('$give @s minecraft:music_disc_13[minecraft:jukebox_playable="mapcraft-data:music/intro"] $(count)\n');
		expect(Object.keys(datapack).filter((p) => p.includes('jukebox_song'))).toHaveLength(1);
	});

	it('writes empty files for a map without sounds', () => {
		const empty = generate({ ...map, sounds: { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] } });
		expect(empty.resourcepack).toEqual({ 'assets/mapcraft/sounds.json': '{}\n' });
		expect(empty.datapack[`${f}/areas.mcfunction`]).toBe('scoreboard players set #area MC_Sound 0\nexecute unless score @s MC_SoundArea = #area MC_Sound run function mapcraft:built_in/sound/area/enter\n');
	});

	it('matches the sounds the boot tests play (node tests/boot/sound-fixture.ts rewrites them)', () => {
		for (const [path, text] of Object.entries(generate(fixture).datapack))
			expect(readFileSync(join(fixtureDir, path), 'utf8'), path).toBe(text);
	});
});
