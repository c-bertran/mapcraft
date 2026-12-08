import type { MapData } from '../mapFile.ts';
import { registriesOf } from '../versions.ts';

// Sound module output: sounds.json and subtitles in the map resource pack, and per sound the functions the runtime
// (datapack mapcraft:sound/…) calls by name through a guard, so a missing one fails only that call.
const base = 'data/mapcraft-data/function/sound';
type Sounds = MapData['sounds'];
type SoundEvent = Sounds['events'][number];

export const DEFAULT_SOURCE = { music: 'music', ambience: 'ambient', voice: 'voice', sfx: 'block', ui: 'ui' } as const;
export const sourceOf = (e: SoundEvent): string => e.source ?? DEFAULT_SOURCE[e.kind];
export const soundId = (path: string): string => path.includes(':') ? path : `mapcraft:${path}`;
export const subtitleKey = (path: string): string => `subtitles.mapcraft.${path.replace(':', '.').replaceAll('/', '.')}`;
// A sound whose length is unknown (an event variant, a file not imported yet) never ends on its own.
const ticks = (seconds?: number) => seconds ? Math.max(1, Math.ceil(seconds * 20)) : 1_000_000;
// One line of text as a JSON text component (also valid SNBT); newlines become spaces.
const component = (text: string) => JSON.stringify(text.replace(/\s*[\r\n]+\s*/g, ' '));
export const voiceLine = (e: SoundEvent): string => e.speaker ? `${e.speaker}: ${e.text ?? ''}` : e.text ?? '';

type Line = NonNullable<MapData['cutscenes'][number]['dialogue']>[number];
/** A cutscene line as shown: a voice line takes its speaker, text and length from the voice sound (S-D4). */
export function resolveDialogue(sounds: Sounds, d: Line): Line & { text: string; duration: number } {
	if (d.voice === undefined) return { ...d, text: d.text ?? '', duration: d.duration ?? 0 };
	const e = sounds.events.find((x) => x.path === d.voice);
	return { ...d, speaker: e?.speaker, text: e?.text ?? '', duration: e?.length ?? 0 };
}

function entry(e: SoundEvent, v: SoundEvent['variants'][number]): unknown {
	const name = v.file !== undefined ? `mapcraft:${v.file}` : v.event!;
	const o: Record<string, unknown> = {
		name, type: v.event !== undefined ? 'event' : undefined, volume: v.volume, pitch: v.pitch, weight: v.weight,
		stream: v.stream, preload: v.preload, attenuation_distance: v.file !== undefined ? e.range : undefined,
	};
	for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
	return Object.keys(o).length === 1 ? name : o;
}

// A music channel entry (one music event, or a list): its tracks in order; the loop restarts at loopFrom (after an intro).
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

// Runs as the player, MC_SoundMusicStep = how many tracks were started. Each track file plays it and arms the end tick.
function channelFiles(c: Channel, files: Record<string, string>) {
	const dir = `${base}/music/${c.id}`;
	const n = c.tracks.length;
	const head = c.loop
		? (c.shuffle ? [] : [`execute if score @s MC_SoundMusicStep matches ${n}.. run scoreboard players set @s MC_SoundMusicStep ${c.loopFrom}`])
		: [`execute if score @s MC_SoundMusicStep matches ${n}.. run return run function mapcraft:sound/music/stop`];
	const pick = c.shuffle ? [`execute store result score #r MC_Sound run random value 0..${n - 1}`] : [];
	const score = c.shuffle ? '#r MC_Sound' : '@s MC_SoundMusicStep';
	files[`${dir}.mcfunction`] = [...head, ...pick, ...c.tracks.map((_, k) => `execute if score ${score} matches ${k} run return run function mapcraft-data:sound/music/${c.id}/${k}`)].join('\n') + '\n';
	c.tracks.forEach((t, k) => {
		files[`${dir}/${k}.mcfunction`] = [
			`playsound ${soundId(t.path)} ${sourceOf(t)} @s ~ ~ ~`,
			`scoreboard players set @s MC_SoundMusicEnd ${ticks(t.length) + Math.round(c.gap * 20)}`,
			'scoreboard players set @s MC_SoundMusicTime 0',
			c.shuffle ? 'scoreboard players add @s MC_SoundMusicStep 1' : `scoreboard players set @s MC_SoundMusicStep ${k + 1}`,
		].join('\n') + '\n';
	});
}

export function generate(map: MapData): { datapack: Record<string, string>; resourcepack: Record<string, string> } {
	const s = map.sounds;
	const own: Record<string, unknown> = {};
	const vanilla: Record<string, unknown> = {};
	const lang: Record<string, string> = {};
	const files: Record<string, string> = {};
	for (const e of [...s.events].sort((a, b) => a.id - b.id)) {
		const subtitle = e.subtitle ? subtitleKey(e.path) : undefined;
		if (subtitle) lang[subtitle] = e.subtitle!;
		const json = { replace: e.replace || undefined, subtitle, sounds: e.variants.map((v) => entry(e, v)) };
		if (e.path.startsWith('minecraft:')) { vanilla[e.path.slice('minecraft:'.length)] = json; continue; }
		own[e.path] = json;
		const id = soundId(e.path);
		const dir = `${base}/event/${e.path}`;
		files[`${dir}/play.mcfunction`] = `playsound ${id} ${sourceOf(e)} @s ~ ~ ~\n`;
		// minVolume 1: players outside the range hear it too, from about 2 blocks away
		files[`${dir}/emit.mcfunction`] = `playsound ${id} ${sourceOf(e)} @a ~ ~ ~ 1 1${e.everywhere ? ' 1' : ''}\n`;
		files[`${dir}/stop.mcfunction`] = `stopsound @s * ${id}\n`;
		// shortcut: the action bar shows the line once (about 3 s), not for the whole voice length; add a per-player timer if long lines need it.
		if (e.kind === 'voice') files[`${dir}/say.mcfunction`] = `playsound ${id} ${sourceOf(e)} @s ~ ~ ~\ntitle @s actionbar ${component(voiceLine(e))}\n`;
		if (e.kind === 'ambience') files[`${base}/ambience/${e.id}.mcfunction`] = [
			// MC_SoundAmbTime is 0 on play and > 0 at the end of the track: a non-looping ambience ends there.
			...(e.loop ?? true ? [] : ['execute if score @s MC_SoundAmbTime matches 1.. run return run function mapcraft:sound/ambience/stop']),
			`playsound ${id} ${sourceOf(e)} @s ~ ~ ~`,
			`scoreboard players set @s MC_SoundAmbEnd ${ticks(e.length)}`,
			'scoreboard players set @s MC_SoundAmbTime 0',
		].join('\n') + '\n';
	}
	if (s.settings.mute_vanilla_music) {
		for (const m of registriesOf(map.info?.minecraftVersion).sound_event.filter((x: string) => x.startsWith('minecraft:music.'))) {
			const key = m.slice('minecraft:'.length);
			vanilla[key] ??= { replace: true, sounds: [] };
		}
	}
	for (const c of channels(s)) channelFiles(c, files);

	// Areas: the highest priority wins (ties: the higher id), so test them from the lowest; 0 = outside every area.
	const triggers = new Map(map.triggers.map((t) => [t.id, t]));
	const areas = [...s.areas].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0) || a.id - b.id);
	files[`${base}/areas.mcfunction`] = [
		'scoreboard players set #area MC_Sound 0',
		...areas.map((a) => {
			const t = triggers.get(a.trigger)!;
			return `execute if entity @s[x=${t.x1},y=${t.y1},z=${t.z1},dx=${t.x2 - t.x1},dy=${t.y2 - t.y1},dz=${t.z2 - t.z1}] run scoreboard players set #area MC_Sound ${a.id}`;
		}),
		'execute unless score @s MC_SoundArea = #area MC_Sound run function mapcraft:built_in/sound/area/enter',
	].join('\n') + '\n';
	// Same music already playing or queued: keep it, so walking between areas of one list does not restart it.
	const music = (m: number, now: boolean) => `execute unless score @s MC_SoundMusic matches ${m} unless score @s MC_SoundMusicNext matches ${m} run function mapcraft:sound/music/${now ? 'play' : 'queue'} {id:${m}}`;
	const ambience = (a?: number) => a === undefined ? 'function mapcraft:sound/ambience/stop' : `execute unless score @s MC_SoundAmb matches ${a} run function mapcraft:sound/ambience/play {id:${a}}`;
	files[`${base}/area/0.mcfunction`] = [
		s.settings.spawn_music === undefined ? 'execute if score @s MC_SoundMusic matches 1.. run scoreboard players set @s MC_SoundMusicNext -1' : music(s.settings.spawn_music, false),
		ambience(undefined),
	].join('\n') + '\n';
	for (const a of areas) files[`${base}/area/${a.id}.mcfunction`] = [...(a.music === undefined ? [] : [music(a.music, a.now ?? false)]), ambience(a.ambience)].join('\n') + '\n';

	const resourcepack: Record<string, string> = { 'assets/mapcraft/sounds.json': JSON.stringify(own, null, 2) + '\n' };
	if (Object.keys(vanilla).length) resourcepack['assets/minecraft/sounds.json'] = JSON.stringify(vanilla, null, 2) + '\n';
	// Lang files of every pack are merged; a namespace of our own keeps the default pack's mapcraft/lang untouched.
	if (Object.keys(lang).length) resourcepack['assets/mapcraft_map/lang/en_us.json'] = JSON.stringify(lang, null, 2) + '\n';
	return { datapack: files, resourcepack };
}
