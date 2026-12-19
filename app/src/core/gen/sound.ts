import type { MapData } from '../mapFile.ts';
import { registriesOf } from '../versions.ts';

const base = 'data/mapcraft-data/function/sound';
const songs = 'data/mapcraft-data/jukebox_song';
type Sounds = MapData['sounds'];
type SoundEvent = Sounds['events'][number];

export const DEFAULT_SOURCE = { music: 'music', ambience: 'ambient', voice: 'voice', sfx: 'block', ui: 'ui' } as const;
export const sourceOf = (e: SoundEvent): string => e.source ?? DEFAULT_SOURCE[e.kind];
export const soundId = (path: string): string => path.includes(':') ? path : `mapcraft:${path}`;
const subtitleKey = (path: string): string => `subtitles.mapcraft.${path.replace(':', '.').replaceAll('/', '.')}`;
export const voiceLine = (e: SoundEvent): string => e.speaker ? `${e.speaker}: ${e.text ?? ''}` : e.text ?? '';

// A sound whose length is unknown (an event variant, a file not imported yet) never ends on its own.
const ticks = (seconds?: number) => seconds ? Math.max(1, Math.ceil(seconds * 20)) : 1_000_000;
const component = (text: string) => JSON.stringify(text.replace(/\s*[\r\n]+\s*/g, ' '));
const lines = (...rows: string[]) => rows.join('\n') + '\n';
const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';

type Line = NonNullable<MapData['cutscenes'][number]['dialogue']>[number];

export function resolveDialogue(sounds: Sounds, d: Line): Line & { text: string; duration: number } {
	if (d.voice === undefined) return { ...d, text: d.text ?? '', duration: d.duration ?? 0 };
	const e = sounds.events.find((x) => x.path === d.voice);
	return { ...d, speaker: e?.speaker, text: e?.text ?? '', duration: e?.length ?? 0 };
}

function entry(e: SoundEvent, v: SoundEvent['variants'][number]): unknown {
	const name = v.file !== undefined ? `mapcraft:${v.file}` : v.event!;
	const fields: Record<string, unknown> = {
		name,
		type: v.event !== undefined ? 'event' : undefined,
		volume: v.volume,
		pitch: v.pitch,
		weight: v.weight,
		stream: v.stream,
		preload: v.preload,
		attenuation_distance: v.file !== undefined ? e.range : undefined,
	};
	const set = Object.entries(fields).filter(([, value]) => value !== undefined);
	return set.length === 1 ? name : Object.fromEntries(set);
}

// A music channel: one music event (with its intro) or a list. The loop restarts at loopFrom.
interface Channel { id: number; tracks: SoundEvent[]; shuffle: boolean; loop: boolean; loopFrom: number; gap: number }

function channels(s: Sounds): Channel[] {
	const byPath = new Map(s.events.map((e) => [e.path, e]));
	const music = s.events.filter((e) => e.kind === 'music' && !e.path.includes(':')).map((e): Channel => {
		const intro = e.intro === undefined ? undefined : byPath.get(e.intro);
		return { id: e.id, tracks: intro ? [intro, e] : [e], shuffle: false, loop: e.loop ?? true, loopFrom: intro ? 1 : 0, gap: 0 };
	});
	const lists = s.lists.map((l): Channel => ({
		id: l.id, tracks: l.tracks.map((t) => byPath.get(t)!), shuffle: l.order === 'shuffle', loop: l.loop ?? true, loopFrom: 0, gap: l.gap ?? 0,
	}));
	return [...music, ...lists].sort((a, b) => a.id - b.id);
}

// Runs as the player; MC_SoundMusicStep counts the tracks started. Each track file plays it, arms the end tick and keeps its index in MC_SoundMusicTrack (music/pop restarts it).
function channelFiles(c: Channel, files: Record<string, string>) {
	const dir = `${base}/music/${c.id}`;
	const n = c.tracks.length;
	const score = c.shuffle ? '#r MC_Sound' : '@s MC_SoundMusicStep';
	const head = c.loop
		? (c.shuffle ? [] : [`execute if score @s MC_SoundMusicStep matches ${n}.. run scoreboard players set @s MC_SoundMusicStep ${c.loopFrom}`])
		: [`execute if score @s MC_SoundMusicStep matches ${n}.. run return run function mapcraft:sound/music/stop`];
	const pick = c.shuffle ? [`execute store result score #r MC_Sound run random value 0..${n - 1}`] : [];
	files[`${dir}.mcfunction`] = lines(...head, ...pick, ...c.tracks.map((_, k) => `execute if score ${score} matches ${k} run return run function mapcraft-data:sound/music/${c.id}/${k}`));
	c.tracks.forEach((t, k) => {
		files[`${dir}/${k}.mcfunction`] = lines(
			`playsound ${soundId(t.path)} ${sourceOf(t)} @s ~ ~ ~`,
			`scoreboard players set @s MC_SoundMusicEnd ${ticks(t.length) + Math.round(c.gap * 20)}`,
			'scoreboard players set @s MC_SoundMusicTime 0',
			`scoreboard players set @s MC_SoundMusicTrack ${k}`,
			c.shuffle ? 'scoreboard players add @s MC_SoundMusicStep 1' : `scoreboard players set @s MC_SoundMusicStep ${k + 1}`,
		);
	});
}

// A disc: its jukebox song, and a macro function ({count}) giving discs of that song to @s.
// The sound is not in the sound_event registry (it only exists in the resource pack), so the song names it inline.
function discFiles(e: SoundEvent, disc: NonNullable<SoundEvent['disc']>, files: Record<string, string>) {
	files[`${songs}/${e.path}.json`] = json({
		sound_event: { sound_id: soundId(e.path) },
		description: { text: disc.description ?? e.subtitle ?? e.path },
		length_in_seconds: e.length,
		comparator_output: disc.comparator,
	});
	files[`${base}/disc/${e.path}/give.mcfunction`] = lines(`$give @s minecraft:music_disc_13[minecraft:jukebox_playable="mapcraft-data:${e.path}"] $(count)`);
}

function eventFiles(e: SoundEvent, files: Record<string, string>) {
	const id = soundId(e.path);
	const dir = `${base}/event/${e.path}`;
	files[`${dir}/play.mcfunction`] = lines(`playsound ${id} ${sourceOf(e)} @s ~ ~ ~`);
	// minVolume 1: players outside the range hear it too, from about 2 blocks away
	files[`${dir}/emit.mcfunction`] = lines(`playsound ${id} ${sourceOf(e)} @a ~ ~ ~ 1 1${e.everywhere ? ' 1' : ''}`);
	const voice = e.kind === 'voice';
	// A voice: its line stays on the action bar for the whole length (built_in/sound/say/tick shows it again every 30 ticks); stopping the voice clears it.
	files[`${dir}/stop.mcfunction`] = lines(`stopsound @s * ${id}`, ...(voice && e.length ? [`execute if score @s MC_SoundSayTime matches 1.. if score @s MC_SoundSayId matches ${e.id} run function mapcraft:built_in/sound/say/clear`] : []));
	if (voice) {
		const title = `title @s actionbar ${component(voiceLine(e))}`;
		// An unknown length shows the line once; the timer of an earlier voice must not keep refreshing it.
		if (e.length) files[`${base}/line/${e.id}.mcfunction`] = lines(title);
		files[`${dir}/say.mcfunction`] = lines(
			`playsound ${id} ${sourceOf(e)} @s ~ ~ ~`,
			...(e.length
				? [`scoreboard players set @s MC_SoundSayId ${e.id}`, `scoreboard players set @s MC_SoundSayTime ${ticks(e.length)}`, 'scoreboard players set @s MC_SoundSayNext 30', `function mapcraft-data:sound/line/${e.id}`]
				: ['scoreboard players set @s MC_SoundSayTime 0', title]),
		);
	}
	if (e.disc) discFiles(e, e.disc, files);
	if (e.kind === 'ambience') {
		files[`${base}/ambience/${e.id}.mcfunction`] = lines(
			// MC_SoundAmbTime is 0 on play and > 0 at the end of the track: a non-looping ambience ends there.
			...(e.loop ?? true ? [] : ['execute if score @s MC_SoundAmbTime matches 1.. run return run function mapcraft:sound/ambience/stop']),
			`playsound ${id} ${sourceOf(e)} @s ~ ~ ~`,
			`scoreboard players set @s MC_SoundAmbEnd ${ticks(e.length)}`,
			'scoreboard players set @s MC_SoundAmbTime 0',
		);
	}
}

// Same music already playing or queued: keep it, so walking between areas of one list does not restart it.
const music = (m: number, now: boolean) => `execute unless score @s MC_SoundMusic matches ${m} unless score @s MC_SoundMusicNext matches ${m} run function mapcraft:sound/music/${now ? 'play' : 'queue'} {id:${m}}`;
const ambience = (a?: number) => a === undefined ? 'function mapcraft:sound/ambience/stop' : `execute unless score @s MC_SoundAmb matches ${a} run function mapcraft:sound/ambience/play {id:${a}}`;

export function generate(map: MapData): { datapack: Record<string, string>; resourcepack: Record<string, string> } {
	const s = map.sounds;
	const own: Record<string, unknown> = {};
	const vanilla: Record<string, unknown> = {};
	const lang: Record<string, string> = {};
	const files: Record<string, string> = {};
	for (const e of [...s.events].sort((a, b) => a.id - b.id)) {
		const subtitle = e.subtitle ? subtitleKey(e.path) : undefined;
		if (subtitle) lang[subtitle] = e.subtitle!;
		const entryJson = { replace: e.replace || undefined, subtitle, sounds: e.variants.map((v) => entry(e, v)) };
		if (e.path.startsWith('minecraft:')) {
			vanilla[e.path.slice('minecraft:'.length)] = entryJson;
			continue;
		}
		own[e.path] = entryJson;
		eventFiles(e, files);
	}
	if (s.settings.mute_vanilla_music) {
		for (const m of registriesOf(map.info?.minecraftVersion).sound_event.filter((x: string) => x.startsWith('minecraft:music.'))) {
			vanilla[m.slice('minecraft:'.length)] ??= { replace: true, sounds: [] };
		}
	}
	for (const c of channels(s)) channelFiles(c, files);

	// The highest priority wins (ties: the higher id), so areas are tested from the lowest; 0 = outside every area.
	const areas = [...s.areas].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0) || a.id - b.id);
	files[`${base}/areas.mcfunction`] = lines(
		'scoreboard players set #area MC_Sound 0',
		...areas.map((a) => `execute if entity @s[tag=mc.z.${a.zone}] run scoreboard players set #area MC_Sound ${a.id}`),
		'execute unless score @s MC_SoundArea = #area MC_Sound run function mapcraft:built_in/sound/area/enter',
	);
	files[`${base}/area/0.mcfunction`] = lines(
		s.settings.spawn_music === undefined ? 'execute if score @s MC_SoundMusic matches 1.. run scoreboard players set @s MC_SoundMusicNext -1' : music(s.settings.spawn_music, false),
		ambience(undefined),
	);
	for (const a of areas) files[`${base}/area/${a.id}.mcfunction`] = lines(...(a.music === undefined ? [] : [music(a.music, a.now ?? false)]), ambience(a.ambience));

	const resourcepack: Record<string, string> = { 'assets/mapcraft/sounds.json': json(own) };
	if (Object.keys(vanilla).length) resourcepack['assets/minecraft/sounds.json'] = json(vanilla);
	// A namespace of our own keeps the default pack's mapcraft/lang untouched when lang files merge.
	if (Object.keys(lang).length) resourcepack['assets/mapcraft_map/lang/en_us.json'] = json(lang);
	return { datapack: files, resourcepack };
}
