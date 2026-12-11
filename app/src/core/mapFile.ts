import { LineCounter, parseDocument, stringify, isNode } from 'yaml';
import * as v from 'valibot';
import { flagSchema, flowSchema } from './flow/schema.ts';

const FILE = 'mapcraft.yaml';

const name = v.pipe(v.string(), v.minLength(1));
const num = v.number();
const int = v.pipe(v.number(), v.integer());
// Ids are kept because the generated datapack names functions and scores after them.
const id = v.pipe(v.number(), v.integer(), v.minValue(1));
const list = <T extends v.GenericSchema>(item: T) => v.optional(v.array(item), []);
const named = v.strictObject({ name, data: v.record(v.string(), v.unknown()) });

// Sounds: one sounds.json event per entry, its variants weighted. A path is the event id without `mapcraft:`;
// a `minecraft:` path overrides a vanilla event. One bad entry makes Minecraft ignore the whole sounds.json.
export const SOUND_KINDS = ['music', 'ambience', 'voice', 'sfx', 'ui'] as const;
export const SOUND_SOURCES = ['master', 'music', 'record', 'weather', 'block', 'hostile', 'neutral', 'player', 'ambient', 'voice', 'ui'] as const;
const soundPath = v.pipe(v.string(), v.regex(/^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/, 'A sound path is [a-z0-9_.-] segments joined by /'));
const variant = v.pipe(v.strictObject({
	file: v.optional(soundPath), // assets/mapcraft/sounds/<file>.ogg
	event: v.optional(v.pipe(v.string(), v.regex(/^[a-z0-9_.-]+:[a-z0-9_./-]+$/))), // another sound event, e.g. minecraft:block.bell.use
	weight: v.optional(v.pipe(num, v.integer(), v.minValue(1))),
	volume: v.optional(v.pipe(num, v.gtValue(0), v.maxValue(1))),
	pitch: v.optional(v.pipe(num, v.minValue(0.5), v.maxValue(2))),
	stream: v.optional(v.boolean()),
	preload: v.optional(v.boolean()),
}), v.check((value) => (value.file === undefined) !== (value.event === undefined), 'A variant needs exactly one of file or event'));
const soundEvent = v.pipe(v.strictObject({
	id,
	path: v.pipe(v.string(), v.regex(/^(minecraft:)?[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/, 'A sound path is [a-z0-9_.-] segments joined by /')),
	kind: v.picklist(SOUND_KINDS),
	source: v.optional(v.picklist(SOUND_SOURCES)),
	subtitle: v.optional(v.string()), // plain text: the generator writes the translation key
	replace: v.optional(v.boolean()),
	loop: v.optional(v.boolean()),
	intro: v.optional(soundPath), // music played once before this one loops
	range: v.optional(v.pipe(num, v.integer(), v.minValue(1))), // blocks: attenuation_distance of every variant
	everywhere: v.optional(v.boolean()), // emit: heard by players outside the range too (playsound minVolume)
	speaker: v.optional(v.string()), text: v.optional(v.string()), // voice: the dialogue line it carries
	length: v.optional(v.pipe(num, v.minValue(0))), // seconds, longest file variant; set on import
	variants: v.array(variant),
}), v.check((value) => !value.replace || value.path.startsWith('minecraft:'), 'Only a minecraft: sound can replace'),
v.check((value) => value.kind === 'voice' || (value.speaker === undefined && value.text === undefined), 'Only a voice has a speaker and a text'));
const sounds = v.strictObject({
	settings: v.optional(v.strictObject({
		mute_vanilla_music: v.optional(v.boolean(), false),
		spawn_music: v.optional(id), // music or list played outside every area
	}), {}),
	events: list(soundEvent),
	lists: list(v.strictObject({
		id, name, tracks: v.pipe(v.array(soundPath), v.minLength(1)),
		order: v.optional(v.picklist(['sequence', 'shuffle'])), loop: v.optional(v.boolean()), gap: v.optional(v.pipe(num, v.minValue(0))),
	})),
	// An area follows a zone (its players' tag); the highest priority wins. music/ambience: ids. now: switch music at once, not at the end of the track.
	areas: list(v.strictObject({
		id, zone: id, music: v.optional(id), ambience: v.optional(id),
		priority: v.optional(v.pipe(num, v.integer())), now: v.optional(v.boolean()),
	})),
});
type Sounds = v.InferOutput<typeof sounds>;
// Cross references of the sounds section, and of cutscene voice lines; returns the first problem.
const soundRefs = (map: { zones: { id: number }[], sounds: Sounds, cutscenes: { dialogue?: { voice?: string }[] }[] }): string | undefined => {
	const s = map.sounds;
	const ids = [...s.events.map((e) => e.id), ...s.lists.map((l) => l.id)];
	if (new Set(ids).size !== ids.length) return 'Sound and music list ids must be unique';
	if (new Set(s.events.map((e) => e.path)).size !== s.events.length) return 'Sound paths must be unique';
	if (new Set(s.areas.map((a) => a.id)).size !== s.areas.length) return 'Sound area ids must be unique';
	const ev = (path: string, kind: string) => s.events.some((e) => e.path === path && e.kind === kind);
	const music = (n?: number) => n === undefined || s.lists.some((l) => l.id === n) || s.events.some((e) => e.id === n && e.kind === 'music');
	if (s.events.some((e) => e.intro !== undefined && !ev(e.intro, 'music'))) return 'An intro names a missing music';
	if (s.lists.some((l) => l.tracks.some((t) => !ev(t, 'music')))) return 'A music list names a missing music';
	if (!music(s.settings.spawn_music)) return 'The spawn music names a missing music or list';
	for (const a of s.areas) {
		if (!map.zones.some((z) => z.id === a.zone)) return `Sound area ${a.id} names a missing zone`;
		if (!music(a.music)) return `Sound area ${a.id} names a missing music or list`;
		if (a.ambience !== undefined && !s.events.some((e) => e.id === a.ambience && e.kind === 'ambience')) return `Sound area ${a.id} names a missing ambience`;
	}
	if (map.cutscenes.some((c) => (c.dialogue ?? []).some((d) => d.voice !== undefined && !ev(d.voice, 'voice')))) return 'A dialogue line names a missing voice';
};

// Advancements: a flat list, a progress one is a node of a tab (root = no parent), a detector is hidden and fires a flow event.
// Ids name the generated files, so renaming never changes them. Trigger validity per version is a generator Problem.
const COLORS = ['black', 'dark_blue', 'dark_green', 'dark_aqua', 'dark_red', 'dark_purple', 'gold', 'gray', 'dark_gray', 'blue', 'green', 'aqua', 'red', 'light_purple', 'yellow', 'white'];
const advText = v.union([v.string(), v.strictObject({
	text: v.string(),
	color: v.optional(v.pipe(v.string(), v.check((value) => COLORS.includes(value) || /^#[0-9a-fA-F]{6}$/.test(value), 'A colour is a name or #rrggbb'))),
	bold: v.optional(v.boolean()), italic: v.optional(v.boolean()), underlined: v.optional(v.boolean()),
	strikethrough: v.optional(v.boolean()), obfuscated: v.optional(v.boolean()),
})]);
const resourceId = v.pipe(v.string(), v.regex(/^[a-z0-9_.-]+:[a-z0-9_./-]+$/, 'Expected a namespaced id like minecraft:stone'));
const criterion = v.strictObject({
	name: v.pipe(v.string(), v.regex(/^[a-z0-9_]{1,32}$/, 'A criterion name is 1 to 32 of [a-z0-9_]')),
	trigger: v.pipe(v.string(), v.regex(/^[a-z0-9_]+$/, 'A trigger is [a-z0-9_], without minecraft:')),
	conditions: v.optional(v.record(v.string(), v.unknown())),
});
const advCommon = {
	id, name,
	criteria: v.pipe(v.array(criterion), v.minLength(1)),
	requirements: v.optional(v.union([v.picklist(['all', 'any']), v.array(v.pipe(v.array(v.string()), v.minLength(1)))]), 'all'),
};
const progress = v.strictObject({
	...advCommon, kind: v.literal('progress'), parent: v.optional(id),
	display: v.strictObject({
		icon: resourceId, title: advText, description: advText,
		frame: v.optional(v.picklist(['task', 'goal', 'challenge']), 'task'),
		background: v.optional(v.string()),
		show_toast: v.optional(v.boolean(), true), announce_to_chat: v.optional(v.boolean(), false), hidden: v.optional(v.boolean(), false),
	}),
	rewards: v.optional(v.strictObject({
		experience: v.optional(v.pipe(num, v.integer(), v.minValue(0))),
		recipes: v.optional(v.array(v.string())), loot: v.optional(v.array(v.string())), function: v.optional(resourceId),
	})),
});
const detector = v.strictObject({ ...advCommon, kind: v.literal('detector') });
const advancement = v.variant('kind', [progress, detector]);
// Unique ids, parents are progress ids without cycle, background on a root only, unique criteria, custom groups name criteria.
const advRefs = (list: v.InferOutput<typeof advancement>[]): string | undefined => {
	if (new Set(list.map((a) => a.id)).size !== list.length) return 'Advancement ids must be unique';
	for (const a of list) {
		if (new Set(a.criteria.map((c) => c.name)).size !== a.criteria.length) return `Advancement ${a.id} has two criteria with the same name`;
		if (Array.isArray(a.requirements) && a.requirements.some((g) => g.some((n) => !a.criteria.some((c) => c.name === n)))) return `Advancement ${a.id} requirements name a missing criterion`;
		if (a.kind !== 'progress') continue;
		if (a.parent !== undefined && a.display.background !== undefined) return `Advancement ${a.id} has a background but is not a root`;
		const seen = new Set<number>();
		for (let p: number | undefined = a.id; p !== undefined;) {
			if (seen.has(p)) return `Advancement ${a.id} is its own ancestor`;
			seen.add(p);
			const q = list.find((x) => x.id === p);
			if (q?.kind !== 'progress') return `Advancement ${a.id} names a missing parent`;
			p = q.parent;
		}
	}
};

const transition = v.picklist(['linear', 'ease', 'ease_in', 'ease_out', 'ease_in_out']);
const keyFields = { t: num, x: num, y: num, z: num, rx: num, ry: num, transition };
const command = v.pipe(v.string(), v.minLength(1), v.regex(/^[^/\r\n][^\r\n]*$/));
const hook = v.strictObject({ command: v.optional(command) });
const endTime = v.union([num, v.literal('end')]);
const snbt = (value: string) => value.startsWith('{') && value.endsWith('}');
// A state is merged into the live actor: these keys would drop its tag or fight the per-tick tp.
// shortcut: also matches the keys nested deeper than the top level, upgrade to an SNBT scan if a real case needs them.
const stateData = v.pipe(v.string(), v.check(snbt, 'State data must be an SNBT compound {…}'),
	v.check((value) => !/[{,]\s*["']?(Tags|Pos|Rotation|UUID)["']?\s*:/.test(value), 'State data must not set Tags, Pos, Rotation or UUID'));
const model = v.pipe(v.string(), v.regex(/^[a-z0-9_.-]+:[a-z0-9_./-]+$/));
// A rig part id; a plain item_display actor has no parts.
const part = v.optional(v.pipe(v.string(), v.regex(/^[a-z0-9_]+$/)));
// Item model swaps on the actor: keys by hand, auto blink every `blink` seconds (0 = off), lips from its dialogue lines.
const face = v.pipe(v.strictObject({
	keys: list(v.strictObject({ t: v.pipe(num, v.minValue(0)), part, model })),
	blink: v.optional(v.pipe(num, v.minValue(0)), 0),
	eyes: v.optional(v.strictObject({ part, open: model, closed: model })),
	lips: v.optional(v.strictObject({ part, closed: model, open: model, wide: model })),
}), v.check((value) => !value.blink || value.eyes !== undefined, 'Auto blink needs the eyes models'));
const faceParts = (f: v.InferOutput<typeof face>) => [...f.keys, f.eyes, f.lips].filter((p) => p !== undefined).map((p) => p.part);

const vec3 = v.tuple([num, num, num]);
const partId = v.pipe(v.string(), v.regex(/^[a-z0-9_]+$/));
// A rig part shows a vanilla block (block_display) or an item with an optional item model (item_display). Pivot, offset and
// scale are in blocks, in the rig space: feet at 0 0 0, facing +Z. The model's lower corner sits at pivot + offset at rest.
const rigPart = v.pipe(v.strictObject({
	id: partId, parent: v.optional(partId),
	block: v.optional(model), item: v.optional(model), model: v.optional(model),
	pivot: vec3, offset: v.optional(vec3), scale: v.optional(vec3),
}), v.check((value) => (value.block === undefined) !== (value.item === undefined), 'A rig part needs exactly one of block or item'),
v.check((value) => value.model === undefined || value.item !== undefined, 'A rig part model needs an item'));
const rig = v.pipe(v.strictObject({ id, name, parts: v.pipe(v.array(rigPart), v.minLength(1)) }),
	v.check((value) => new Set(value.parts.map((p) => p.id)).size === value.parts.length, 'Rig part ids must be unique'),
	v.check((value) => value.parts.every((p) => p.parent === undefined || value.parts.some((q) => q.id === p.parent)), 'A rig part names a missing parent'),
	v.check((value) => value.parts.every((p) => {
		const seen = new Set<string>();
		for (let q: typeof p | undefined = p; q?.parent !== undefined; q = value.parts.find((r) => r.id === q!.parent)) {
			if (seen.has(q.id)) return false;
			seen.add(q.id);
		}
		return true;
	}), 'Rig parts must not be their own parent'));
type Rig = v.InferOutput<typeof rig>;
const actor = v.pipe(v.strictObject({
	id, name,
	entity: v.pipe(v.string(), v.regex(/^[a-z0-9_.-]+:[a-z0-9_./-]+$/), v.check((value) => value !== 'minecraft:player')),
	data: v.optional(v.pipe(v.string(), v.check((value) => value === '' || snbt(value))), ''),
	from: v.optional(num), to: v.optional(endTime),
	ai: v.optional(v.boolean(), false), silent: v.optional(v.boolean(), true),
	invulnerable: v.optional(v.boolean(), true), gravity: v.optional(v.boolean(), true),
	keys: list(v.strictObject(keyFields)),
	// t in seconds from the cutscene start: the actor runs `data merge entity @s <data>` at that tick
	states: v.optional(v.array(v.strictObject({ t: v.pipe(num, v.minValue(0)), data: stateData }))),
	face: v.optional(face),
	// rig: id of a top-level rig, whose parts ride the actor; bones rotate a part (degrees, applied Z, then X, then Y) around its pivot
	rig: v.optional(id),
	bones: v.optional(v.array(v.strictObject({ t: v.pipe(num, v.minValue(0)), part: partId, rx: num, ry: num, rz: num, transition: v.optional(transition, 'linear') }))),
}), v.check((value) => typeof value.to !== 'number' || value.from === undefined || value.to >= value.from),
v.check((value) => value.rig !== undefined || !value.face || (value.entity === 'minecraft:item_display' && faceParts(value.face).every((p) => p === undefined)), 'A face needs an item_display actor, without parts'),
v.check((value) => value.rig === undefined || !value.face || faceParts(value.face).every((p) => p !== undefined), 'A face on a rig actor names a part'),
v.check((value) => value.rig !== undefined || !value.bones?.length, 'Bones need a rig'));
// Every rig an actor names exists, and its bones and face name parts of that rig (face parts are item parts).
const rigRefs = (map: { rigs?: Rig[], cutscenes: { actors: v.InferOutput<typeof actor>[] }[] }) => map.cutscenes.every((c) => c.actors.every((a) => {
	if (a.rig === undefined) return true;
	const r = (map.rigs ?? []).find((x) => x.id === a.rig);
	if (!r) return false;
	const item = (id?: string) => r.parts.some((p) => p.id === id && p.item !== undefined);
	return (a.bones ?? []).every((b) => r.parts.some((p) => p.id === b.part)) && (!a.face || faceParts(a.face).every(item));
}));
const event = v.pipe(v.strictObject({
	id, name, t: num, to: v.optional(endTime), command: v.optional(command),
}), v.check((value) => typeof value.to !== 'number' || value.to >= value.t));

// A line links a voice sound (its speaker, text and length come from the sound) or holds a silent text.
// actor: id of the actor who speaks the line; its face lips move for the duration, and the voice comes from it.
const dialogue = v.pipe(v.strictObject({
	id, t: num, voice: v.optional(soundPath), speaker: v.optional(v.string()), actor: v.optional(id),
	text: v.optional(v.string()), duration: v.optional(v.pipe(num, v.minValue(0))),
	display: v.picklist(['subtitle', 'title', 'chat']),
}), v.check((value) => value.voice !== undefined
	? value.text === undefined && value.speaker === undefined && value.duration === undefined
	: value.text !== undefined && value.duration !== undefined, 'A dialogue line has a voice, or a text and a duration'));

const sceneSound = v.strictObject({
	id, t: v.pipe(num, v.minValue(0)),
	sound: v.pipe(v.string(), v.regex(/^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/)),
	source: v.optional(v.picklist(SOUND_SOURCES), "master"),
	volume: v.optional(v.pipe(num, v.minValue(0)), 1), pitch: v.optional(v.pipe(num, v.minValue(0.5), v.maxValue(2)), 1),
	at: v.optional(v.union([v.literal("camera"), id]), "camera"),
});

const MapSchema = v.pipe(v.strictObject({
	version: v.literal(2, 'Unsupported map file version: expected "version: 2" (a version 1 map is not migrated: its music section became sounds)'),
	info: v.optional(v.strictObject({ name: v.string(), minecraftVersion: v.string() })),
	// Zones: boxes (inclusive blocks) and the events enter / exit / inside. body = the hitbox touches a box, feet = the block under the feet is in it.
	// entities absent = players only; types [] = every entity but Mapcraft's technical ones. Types and tag go into a selector, so they are checked.
	zones: v.optional(v.pipe(v.array(v.strictObject({
		id, name,
		boxes: v.pipe(v.array(v.strictObject({ x1: int, y1: int, z1: int, x2: int, y2: int, z2: int })), v.minLength(1)),
		detect: v.optional(v.picklist(['body', 'feet']), 'body'),
		enabled: v.optional(v.boolean(), true),
		entities: v.optional(v.strictObject({
			types: v.array(v.pipe(v.string(), v.regex(/^#?[a-z0-9_.-]+:[a-z0-9_./-]+$/))),
			tag: v.optional(v.pipe(v.string(), v.regex(/^[A-Za-z0-9_.+-]+$/))),
		})),
	})), v.check((value) => new Set(value.map((z) => z.id)).size === value.length, 'Zone ids must be unique')), []),
	// Camera keys: t in seconds from the start, x y z = the eyes, rx = yaw, ry = pitch; transition shapes the way to the next key.
	cutscenes: list(v.pipe(v.strictObject({
		id, name,
		description: v.optional(v.string(), ''),
		end: v.optional(v.variant('mode', [
			v.strictObject({ mode: v.literal('origin') }),
			v.strictObject({ mode: v.literal('last') }),
			v.strictObject({ mode: v.literal('point'), x: num, y: num, z: num, rx: num, ry: num }),
		]), { mode: 'origin' }),
		camera: v.optional(v.strictObject({
			smooth: v.optional(v.boolean(), false),
			keys: list(v.strictObject({ ...keyFields, cut: v.optional(v.boolean(), false) })),
		}), { smooth: false, keys: [] }),
		actors: list(actor), events: list(event), dialogue: v.optional(v.array(dialogue)), sounds: v.optional(v.array(sceneSound)),
		start: v.optional(hook, {}), during: v.optional(hook, {}), end_hook: v.optional(hook, {}),
	}), v.check((value) => new Set(value.actors.map((a) => a.id)).size === value.actors.length &&
		new Set(value.events.map((e) => e.id)).size === value.events.length &&
		new Set((value.dialogue ?? []).map((d) => d.id)).size === (value.dialogue ?? []).length &&
		new Set((value.sounds ?? []).map((s) => s.id)).size === (value.sounds ?? []).length),
	v.check((value) => (value.dialogue ?? []).every((d) => d.actor === undefined || value.actors.some((a) => a.id === d.actor)), 'A dialogue line names a missing actor'))),
	rigs: v.optional(v.pipe(v.array(rig), v.check((value) => new Set(value.map((r) => r.id)).size === value.length, 'Rig ids must be unique'))),
	sounds: v.optional(sounds, { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }),
	// Flags: named integers (map: one value, player: one per player). Flows: one event node, then conditions and actions, see core/flow.
	flags: v.optional(flagSchema),
	flows: v.optional(flowSchema),
	recipes: list(named),
	advancements: list(advancement),
	advancement_settings: v.optional(v.strictObject({ hide_vanilla: v.optional(v.boolean()) })),
}), v.check((value) => rigRefs(value), 'An actor names a missing rig, or a part its rig does not have (face parts must be item parts)'),
v.rawCheck(({ dataset, addIssue }) => {
	const problem = dataset.typed ? soundRefs(dataset.value) ?? advRefs(dataset.value.advancements) : undefined;
	if (problem) addIssue({ message: problem });
}));

export type MapData = v.InferOutput<typeof MapSchema>;
export type Advancement = MapData['advancements'][number];

export class MapFileError extends Error {
	readonly line?: number;
	constructor(message: string, line?: number) {
		super(line === undefined ? message : `${message} (line ${line})`);
		this.name = 'MapFileError';
		this.line = line;
	}
}

/** Eye height of a standing player: camera keys are eye positions, player feet are this much lower. */
export const EYE_HEIGHT = 1.62;

export function parseMap(text: string): MapData {
	const lineCounter = new LineCounter();
	const doc = parseDocument(text, { lineCounter });
	const err = doc.errors[0];
	if (err) throw new MapFileError(err.message.split('\n')[0], err.linePos?.[0].line);

	const res = v.safeParse(MapSchema, doc.toJS());
	if (res.success) return res.output;

	const issue = res.issues[0];
	const path = (issue.path ?? []).map((p) => p.key as string | number);
	// A missing key has no node: report the closest parent that exists.
	let node: unknown;
	while (!isNode(node = doc.getIn(path, true)) && path.length) path.pop();
	const offset = isNode(node) ? node.range?.[0] : undefined;
	const where = path.length ? ` at "${path.join('.')}"` : '';
	throw new MapFileError(`${issue.message}${where}`, offset === undefined ? 1 : lineCounter.linePos(offset).line);
}

export function stringifyMap(data: MapData): string {
	return stringify(data);
}

export interface MapFs {
	readTextFile(path: string): Promise<string>;
	writeTextFile(path: string, data: string): Promise<void>;
	rename(oldPath: string, newPath: string): Promise<void>;
}

export async function saveMap(dir: string, data: MapData, fs: MapFs): Promise<void> {
	const path = `${dir}/${FILE}`;
	await fs.writeTextFile(`${path}.tmp`, stringifyMap(data));
	await fs.rename(`${path}.tmp`, path);
}

export async function loadMap(dir: string, fs: MapFs): Promise<MapData> {
	return parseMap(await fs.readTextFile(`${dir}/${FILE}`));
}
