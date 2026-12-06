import type { MapData } from '@/app/core/mapFile';
import { soundId } from '@/app/core/gen/sound';

// Pure sound-module logic (no Tauri): presets, import grouping, references, renames and problems.
export type Sounds = MapData['sounds'];
export type SoundEvent = Sounds['events'][number];
export type Variant = SoundEvent['variants'][number];
export type Kind = SoundEvent['kind'];
export type MusicList = Sounds['lists'][number];
export type Area = Sounds['areas'][number];

export const KINDS: Kind[] = ['music', 'ambience', 'voice', 'sfx', 'ui'];
// What a new sound of each kind starts with (the yaml keeps them, so the generator needs no hidden defaults).
export const PRESETS: Record<Kind, { loop?: boolean, stream?: boolean, preload?: boolean, mono: boolean }> = {
	music: { loop: true, stream: true, mono: false },
	ambience: { loop: true, stream: true, mono: false },
	voice: { mono: true },
	sfx: { mono: true },
	ui: { preload: true, mono: false },
};
// The kind a folder suggests (its first segment), else sfx.
export const kindOfPath = (path: string): Kind => {
	const top = path.split('/')[0];
	return ({ music: 'music', amb: 'ambience', ambience: 'ambience', voice: 'voice', ui: 'ui' } as Record<string, Kind>)[top] ?? 'sfx';
};

export const nextId = (s: Sounds): number => Math.max(0, ...s.events.map((e) => e.id), ...s.lists.map((l) => l.id)) + 1;
export const folderOf = (path: string): string => path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
export const nameOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1);

/** "Pas Gravier 01.WAV" -> "pas_gravier_01": Minecraft sound paths are [a-z0-9_.-]. */
export const normalizeName = (file: string): string =>
	file.replace(/\.[a-z0-9]+$/i, '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'sound';

/** Files whose names differ only by a trailing number (step_01, step_02) become one sound with variants. */
export function groupFiles(names: string[]): { name: string, files: string[] }[] {
	const groups = new Map<string, string[]>();
	for (const n of names) {
		const base = n.replace(/[_.-]?\d+$/, '');
		const key = base && base !== n ? base : n;
		groups.set(key, [...(groups.get(key) ?? []), n]);
	}
	// A lone numbered file keeps its own name.
	return [...groups].map(([name, files]) => files.length > 1 ? { name, files: files.sort() } : { name: files[0], files });
}

export type Use = { type: 'cutscene', id: number, name: string, voice: boolean } | { type: 'list' | 'intro', id: number, name: string } | { type: 'area', id: number, trigger: string } | { type: 'spawn' };
/** Who plays this sound: cutscene tracks and voice lines, music lists, intros, areas and the spawn music. */
export function usedBy(map: MapData, e: SoundEvent): Use[] {
	const s = map.sounds;
	const out: Use[] = [];
	for (const c of map.cutscenes) {
		if ((c.sounds ?? []).some((x) => x.sound === soundId(e.path))) out.push({ type: 'cutscene', id: c.id, name: c.name, voice: false });
		if ((c.dialogue ?? []).some((d) => d.voice === e.path)) out.push({ type: 'cutscene', id: c.id, name: c.name, voice: true });
	}
	for (const l of s.lists) if (l.tracks.includes(e.path)) out.push({ type: 'list', id: l.id, name: l.name });
	for (const m of s.events) if (m.intro === e.path) out.push({ type: 'intro', id: m.id, name: m.path });
	const lists = new Set([e.id, ...s.lists.filter((l) => l.tracks.includes(e.path)).map((l) => l.id)]);
	for (const a of s.areas) if ((a.music !== undefined && lists.has(a.music)) || a.ambience === e.id)
		out.push({ type: 'area', id: a.id, trigger: map.triggers.find((t) => t.id === a.trigger)?.name ?? `#${a.trigger}` });
	if (s.settings.spawn_music !== undefined && lists.has(s.settings.spawn_music)) out.push({ type: 'spawn' });
	return out;
}

/** Renames a sound path and every reference to it in the map, in place (one save, one undo step). Files stay where they are. */
export function renameSound(map: MapData, from: string, to: string): void {
	const s = map.sounds;
	for (const e of s.events) {
		if (e.path === from) e.path = to;
		if (e.intro === from) e.intro = to;
	}
	for (const l of s.lists) l.tracks = l.tracks.map((t) => t === from ? to : t);
	for (const c of map.cutscenes) {
		for (const x of c.sounds ?? []) if (x.sound === soundId(from)) x.sound = soundId(to);
		for (const d of c.dialogue ?? []) if (d.voice === from) d.voice = to;
	}
}

/** Removes a sound and the references that would make the map invalid (list tracks, intros, areas, voice lines become silent text). */
export function deleteSound(map: MapData, e: SoundEvent): void {
	const s = map.sounds;
	s.events = s.events.filter((x) => x !== e);
	for (const m of s.events) if (m.intro === e.path) delete m.intro;
	for (const l of s.lists) l.tracks = l.tracks.filter((t) => t !== e.path);
	s.lists = s.lists.filter((l) => l.tracks.length);
	const ids = new Set([...s.events.map((x) => x.id), ...s.lists.map((l) => l.id)]);
	for (const a of s.areas) {
		if (a.music !== undefined && !ids.has(a.music)) delete a.music;
		if (a.ambience !== undefined && !ids.has(a.ambience)) delete a.ambience;
	}
	if (s.settings.spawn_music !== undefined && !ids.has(s.settings.spawn_music)) delete s.settings.spawn_music;
	for (const c of map.cutscenes) for (const d of c.dialogue ?? []) if (d.voice === e.path) {
		delete d.voice;
		Object.assign(d, { speaker: e.speaker, text: e.text ?? '', duration: e.length ?? 3 });
	}
}

export interface FileInfo { channels?: number, duration?: number }
export interface Problem { level: 'err' | 'warn', key: string, path?: string, file?: string }
/** Problems of the sounds section; `files` = the .ogg files on disk (paths without the extension) with what is known about them. */
export function problems(map: MapData, files: Map<string, FileInfo>): Problem[] {
	const out: Problem[] = [];
	const used = new Set<string>();
	for (const e of map.sounds.events) {
		for (const v of e.variants) {
			if (v.file === undefined) continue;
			used.add(v.file);
			if (!files.has(v.file)) out.push({ level: 'err', key: 'missing', path: e.path, file: v.file });
			else if (e.kind === 'sfx' && (files.get(v.file)?.channels ?? 1) > 1) out.push({ level: 'warn', key: 'stereo', path: e.path, file: v.file });
		}
		if (!e.variants.length) out.push({ level: 'warn', key: 'empty', path: e.path });
		if ((e.kind === 'music' || e.kind === 'ambience') && e.length === undefined && e.variants.some((v) => v.file !== undefined)) out.push({ level: 'warn', key: 'length', path: e.path });
		if (e.kind === 'voice' && !e.text) out.push({ level: 'warn', key: 'noText', path: e.path });
	}
	const own = new Set(map.sounds.events.map((e) => soundId(e.path)));
	for (const c of map.cutscenes) for (const x of c.sounds ?? [])
		if (x.sound.startsWith('mapcraft:') && !own.has(x.sound)) out.push({ level: 'err', key: 'broken', path: x.sound.slice('mapcraft:'.length), file: c.name });
	for (const f of files.keys()) if (!used.has(f)) out.push({ level: 'warn', key: 'orphan', file: f });
	return out;
}

/** Index of a variant drawn by weight, as the client does. */
export function drawVariant(variants: Variant[], r = Math.random()): number {
	const total = variants.reduce((n, v) => n + (v.weight ?? 1), 0);
	let x = r * total;
	for (let i = 0; i < variants.length; i++) if ((x -= variants[i].weight ?? 1) < 0) return i;
	return variants.length - 1;
}
