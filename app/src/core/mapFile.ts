import { LineCounter, parseDocument, stringify, isNode } from 'yaml';
import * as v from 'valibot';
import { flagSchema, flowSchema } from './flow/schema.ts';
import { FLAG_NAME } from './flow/registry.ts';

const FILE = 'mapcraft.yaml';

const name = v.pipe(v.string(), v.minLength(1));
const num = v.number();
const int = v.pipe(num, v.integer());
const nonNegative = v.pipe(num, v.minValue(0));
const bool = v.optional(v.boolean());
const flag = (fallback: boolean) => v.optional(v.boolean(), fallback);
const opt = v.optional;
const str = (re: RegExp, message?: string) => v.pipe(v.string(), v.regex(re, message));
const nsId = /^[a-z0-9_.-]+:[a-z0-9_./-]+$/;
// Ids are kept because the generated datapack names functions and scores after them.
const id = v.pipe(int, v.minValue(1));
const list = <T extends v.GenericSchema>(item: T) => v.optional(v.array(item), []);
const unique = (items: { id: number }[]) => new Set(items.map((item) => item.id)).size === items.length;
const named = v.strictObject({ name, data: v.record(v.string(), v.unknown()) });

const SOUND_KINDS = ['music', 'ambience', 'voice', 'sfx', 'ui'] as const;
export const SOUND_SOURCES = ['master', 'music', 'record', 'weather', 'block', 'hostile', 'neutral', 'player', 'ambient', 'voice', 'ui'] as const;
const soundPathMessage = 'A sound path is [a-z0-9_.-] segments joined by /';
const soundPath = str(/^[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/, soundPathMessage);
const pitch = v.pipe(num, v.minValue(0.5), v.maxValue(2));

const variant = v.pipe(
	v.strictObject({
		file: v.optional(soundPath),
		event: opt(str(nsId)),
		weight: opt(id),
		volume: v.optional(v.pipe(num, v.gtValue(0), v.maxValue(1))),
		pitch: v.optional(pitch),
		stream: bool,
		preload: bool,
	}),
	v.check((value) => (value.file === undefined) !== (value.event === undefined), 'A variant needs exactly one of file or event'),
);

const soundEvent = v.pipe(
	v.strictObject({
		id,
		path: str(/^(minecraft:)?[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/, soundPathMessage),
		kind: v.picklist(SOUND_KINDS),
		source: v.optional(v.picklist(SOUND_SOURCES)),
		subtitle: v.optional(v.string()),
		replace: bool,
		loop: bool,
		intro: v.optional(soundPath),
		range: opt(id),
		everywhere: bool,
		speaker: v.optional(v.string()),
		text: v.optional(v.string()),
		length: v.optional(nonNegative),
		// A music disc playing this sound in a jukebox: absent = not a disc. description defaults to the subtitle, else the path.
		disc: v.optional(v.strictObject({
			description: v.optional(v.string()),
			comparator: v.optional(v.pipe(int, v.minValue(0), v.maxValue(15)), 15),
		})),
		variants: v.array(variant),
	}),
	v.check((value) => !value.replace || value.path.startsWith('minecraft:'), 'Only a minecraft: sound can replace'),
	v.check((value) => value.disc === undefined || (!value.path.includes(':') && value.length !== undefined), 'A disc needs a map sound with a known length'),
	v.check((value) => value.kind === 'voice' || (value.speaker === undefined && value.text === undefined), 'Only a voice has a speaker and a text'),
);

const sounds = v.strictObject({
	settings: v.optional(
		v.strictObject({
			mute_vanilla_music: flag(false),
			spawn_music: v.optional(id),
		}),
		{},
	),
	events: list(soundEvent),
	lists: list(
		v.strictObject({
			id,
			name,
			tracks: v.pipe(v.array(soundPath), v.minLength(1)),
			order: v.optional(v.picklist(['sequence', 'shuffle'])),
			loop: bool,
			gap: v.optional(nonNegative),
		}),
	),
	areas: list(
		v.strictObject({
			id,
			zone: id,
			music: v.optional(id),
			ambience: v.optional(id),
			priority: v.optional(int),
			now: bool,
		}),
	),
});
type Sounds = v.InferOutput<typeof sounds>;

type SoundMap = { zones: { id: number }[]; sounds: Sounds; cutscenes: { dialogue?: { voice?: string }[] }[]; npcs?: { lines: { voice?: string }[] }[] };

function soundRefs(map: SoundMap): string | undefined {
	const { events, lists, areas, settings } = map.sounds;
	if (!unique([...events, ...lists])) {
		return 'Sound and music list ids must be unique';
	}
	if (new Set(events.map((e) => e.path)).size !== events.length) {
		return 'Sound paths must be unique';
	}
	if (!unique(areas)) {
		return 'Sound area ids must be unique';
	}
	const hasEvent = (path: string, kind: string) => events.some((e) => e.path === path && e.kind === kind);
	const hasMusic = (n?: number) => n === undefined || lists.some((l) => l.id === n) || events.some((e) => e.id === n && e.kind === 'music');
	if (events.some((e) => e.intro !== undefined && !hasEvent(e.intro, 'music'))) {
		return 'An intro names a missing music';
	}
	if (lists.some((l) => l.tracks.some((t) => !hasEvent(t, 'music')))) {
		return 'A music list names a missing music';
	}
	if (!hasMusic(settings.spawn_music)) {
		return 'The spawn music names a missing music or list';
	}
	for (const area of areas) {
		if (!map.zones.some((z) => z.id === area.zone)) {
			return 'Sound area ' + area.id + ' names a missing zone';
		}
		if (!hasMusic(area.music)) {
			return 'Sound area ' + area.id + ' names a missing music or list';
		}
		if (area.ambience !== undefined && !events.some((e) => e.id === area.ambience && e.kind === 'ambience')) {
			return 'Sound area ' + area.id + ' names a missing ambience';
		}
	}
	const dialogue = map.cutscenes.flatMap((c) => c.dialogue ?? []);
	if (dialogue.some((d) => d.voice !== undefined && !hasEvent(d.voice, 'voice'))) {
		return 'A dialogue line names a missing voice';
	}
	if ((map.npcs ?? []).some((n) => n.lines.some((l) => l.voice !== undefined && !hasEvent(l.voice, 'voice')))) {
		return 'An NPC line names a missing voice';
	}
}

const COLORS = ['black', 'dark_blue', 'dark_green', 'dark_aqua', 'dark_red', 'dark_purple', 'gold', 'gray', 'dark_gray', 'blue', 'green', 'aqua', 'red', 'light_purple', 'yellow', 'white'];
const advText = v.union([
	v.string(),
	v.strictObject({
		text: v.string(),
		color: v.optional(v.pipe(v.string(), v.check((value) => COLORS.includes(value) || /^#[0-9a-fA-F]{6}$/.test(value), 'A colour is a name or #rrggbb'))),
		bold: bool,
		italic: bool,
		underlined: bool,
		strikethrough: bool,
		obfuscated: bool,
	}),
]);
const resourceId = str(nsId, 'Expected a namespaced id like minecraft:stone');
const criterion = v.strictObject({
	name: str(/^[a-z0-9_]{1,32}$/, 'A criterion name is 1 to 32 of [a-z0-9_]'),
	trigger: str(/^[a-z0-9_]+$/, 'A trigger is [a-z0-9_], without minecraft:'),
	conditions: v.optional(v.record(v.string(), v.unknown())),
});
const advCommon = {
	id,
	name,
	criteria: v.pipe(v.array(criterion), v.minLength(1)),
	requirements: v.optional(v.union([v.picklist(['all', 'any']), v.array(v.pipe(v.array(v.string()), v.minLength(1)))]), 'all'),
};
const progress = v.strictObject({
	...advCommon,
	kind: v.literal('progress'),
	parent: v.optional(id),
	display: v.strictObject({
		icon: resourceId,
		title: advText,
		description: advText,
		frame: v.optional(v.picklist(['task', 'goal', 'challenge']), 'task'),
		background: v.optional(v.string()),
		show_toast: flag(true),
		announce_to_chat: flag(false),
		hidden: flag(false),
	}),
	rewards: v.optional(
		v.strictObject({
			experience: opt(v.pipe(int, v.minValue(0))),
			recipes: v.optional(v.array(v.string())),
			loot: v.optional(v.array(v.string())),
			function: v.optional(resourceId),
		}),
	),
	// Replaces a vanilla advancement; `extra` keeps the vanilla fields the editor does not model.
	override: v.optional(v.strictObject({
		id: str(/^minecraft:[a-z0-9_./-]+$/, 'Expected a vanilla id like minecraft:story/mine_stone'),
		parent: v.optional(resourceId),
		extra: v.optional(v.record(v.string(), v.unknown())),
	})),
});
const detector = v.strictObject({ ...advCommon, kind: v.literal('detector') });
const advancement = v.variant('kind', [progress, detector]);

function advRefs(advancements: v.InferOutput<typeof advancement>[]): string | undefined {
	if (!unique(advancements)) {
		return 'Advancement ids must be unique';
	}
	for (const a of advancements) {
		const prefix = 'Advancement ' + a.id;
		if (new Set(a.criteria.map((c) => c.name)).size !== a.criteria.length) {
			return prefix + ' has two criteria with the same name';
		}
		if (Array.isArray(a.requirements) && a.requirements.some((group) => group.some((n) => !a.criteria.some((c) => c.name === n)))) {
			return prefix + ' requirements name a missing criterion';
		}
		if (a.kind !== 'progress') {
			continue;
		}
		if ((a.parent ?? a.override?.parent) !== undefined && a.display.background !== undefined) {
			return prefix + ' has a background but is not a root';
		}
		if (a.override && a.parent !== undefined) {
			return prefix + ' overrides a vanilla advancement and keeps its vanilla parent';
		}
		if (a.override && advancements.some((x) => x !== a && x.kind === 'progress' && x.override?.id === a.override?.id)) {
			return prefix + ' overrides ' + a.override.id + ' twice';
		}
		const seen = new Set<number>();
		for (let p: number | undefined = a.id; p !== undefined;) {
			if (seen.has(p)) {
				return prefix + ' is its own ancestor';
			}
			seen.add(p);
			const q = advancements.find((x) => x.id === p);
			if (q?.kind !== 'progress') {
				return prefix + ' names a missing parent';
			}
			p = q.parent;
		}
	}
}

const transition = v.picklist(['linear', 'ease', 'ease_in', 'ease_out', 'ease_in_out']);
const keyFields = { t: num, x: num, y: num, z: num, rx: num, ry: num, transition, turn: v.optional(v.picklist(['right', 'left'])) };
const command = v.pipe(v.string(), v.minLength(1), v.regex(/^[^/\r\n][^\r\n]*$/));
const hook = v.strictObject({ command: v.optional(command) });
const endTime = v.union([num, v.literal('end')]);
const snbt = (value: string) => value.startsWith('{') && value.endsWith('}');
// shortcut: also matches the keys nested deeper than the top level, upgrade to an SNBT scan if a real case needs them.
const stateData = v.pipe(
	v.string(),
	v.check(snbt, 'State data must be an SNBT compound {…}'),
	v.check((value) => !/[{,]\s*["']?(Tags|Pos|Rotation|UUID)["']?\s*:/.test(value), 'State data must not set Tags, Pos, Rotation or UUID'),
);
const model = str(nsId);
const partId = str(/^[a-z0-9_]+$/);
const part = v.optional(partId);

const face = v.pipe(
	v.strictObject({
		keys: list(v.strictObject({ t: nonNegative, part, model })),
		blink: v.optional(nonNegative, 0),
		eyes: v.optional(v.strictObject({ part, open: model, closed: model })),
		lips: v.optional(v.strictObject({ part, closed: model, open: model, wide: model })),
	}),
	v.check((value) => !value.blink || value.eyes !== undefined, 'Auto blink needs the eyes models'),
);
const faceParts = (f: v.InferOutput<typeof face>) => [...f.keys, f.eyes, f.lips].filter((p) => p !== undefined).map((p) => p.part);

const vec3 = v.tuple([num, num, num]);
const rigPart = v.pipe(
	v.strictObject({
		id: partId,
		parent: v.optional(partId),
		block: v.optional(model),
		item: v.optional(model),
		model: v.optional(model),
		pivot: vec3,
		offset: v.optional(vec3),
		scale: v.optional(vec3),
	}),
	v.check((value) => (value.block === undefined) !== (value.item === undefined), 'A rig part needs exactly one of block or item'),
	v.check((value) => value.model === undefined || value.item !== undefined, 'A rig part model needs an item'),
);
const rig = v.pipe(
	v.strictObject({ id, name, parts: v.pipe(v.array(rigPart), v.minLength(1)) }),
	v.check((value) => new Set(value.parts.map((p) => p.id)).size === value.parts.length, 'Rig part ids must be unique'),
	v.check((value) => value.parts.every((p) => p.parent === undefined || value.parts.some((q) => q.id === p.parent)), 'A rig part names a missing parent'),
	v.check(
		(value) =>
			value.parts.every((p) => {
				const seen = new Set<string>();
				for (let q: typeof p | undefined = p; q?.parent !== undefined; q = value.parts.find((r) => r.id === q!.parent)) {
					if (seen.has(q.id)) {
						return false;
					}
					seen.add(q.id);
				}
				return true;
			}),
		'Rig parts must not be their own parent',
	),
);
type Rig = v.InferOutput<typeof rig>;

const actor = v.pipe(
	v.strictObject({
		id,
		name,
		entity: v.pipe(model, v.check((value) => value !== 'minecraft:player')),
		data: v.optional(v.pipe(v.string(), v.check((value) => value === '' || snbt(value))), ''),
		from: v.optional(num),
		to: v.optional(endTime),
		ai: flag(false),
		silent: flag(true),
		invulnerable: flag(true),
		gravity: flag(true),
		keys: list(v.strictObject(keyFields)),
		// transition absent = the state applies at once (no Pose interpolation towards the next state)
		states: v.optional(v.array(v.strictObject({ t: nonNegative, data: stateData, transition: v.optional(transition) }))),
		face: v.optional(face),
		rig: v.optional(id),
		npc: v.optional(id),
		bones: v.optional(v.array(v.strictObject({ t: nonNegative, part: partId, rx: num, ry: num, rz: num, transition: v.optional(transition, 'linear') }))),
	}),
	v.check((value) => typeof value.to !== 'number' || value.from === undefined || value.to >= value.from),
	v.check((value) => value.rig !== undefined || !value.face || (value.entity === 'minecraft:item_display' && faceParts(value.face).every((p) => p === undefined)), 'A face needs an item_display actor, without parts'),
	v.check((value) => value.rig === undefined || !value.face || faceParts(value.face).every((p) => p !== undefined), 'A face on a rig actor names a part'),
	v.check((value) => value.rig !== undefined || !value.bones?.length, 'Bones need a rig'),
	v.check((value) => value.rig === undefined || value.npc === undefined, 'An NPC actor cannot also have a rig'),
);

type RigMap = { rigs?: Rig[]; cutscenes: { actors: v.InferOutput<typeof actor>[] }[] };

function rigRefs(map: RigMap) {
	return map.cutscenes.every((c) =>
		c.actors.every((a) => {
			if (a.rig === undefined) {
				return true;
			}
			const found = (map.rigs ?? []).find((x) => x.id === a.rig);
			if (!found) {
				return false;
			}
			const isItem = (partName?: string) => found.parts.some((p) => p.id === partName && p.item !== undefined);
			const bonesOk = (a.bones ?? []).every((b) => found.parts.some((p) => p.id === b.part));
			return bonesOk && (!a.face || faceParts(a.face).every(isItem));
		}),
	);
}

const event = v.pipe(
	v.strictObject({ id, name, t: num, to: v.optional(endTime), command: v.optional(command) }),
	v.check((value) => typeof value.to !== 'number' || value.to >= value.t),
);

const dialogue = v.pipe(
	v.strictObject({
		id,
		t: num,
		voice: v.optional(soundPath),
		speaker: v.optional(v.string()),
		actor: v.optional(id),
		text: v.optional(v.string()),
		duration: v.optional(nonNegative),
		display: v.picklist(['subtitle', 'title', 'chat']),
	}),
	v.check(
		(value) =>
			value.voice !== undefined
				? value.text === undefined && value.speaker === undefined && value.duration === undefined
				: value.text !== undefined && value.duration !== undefined,
		'A dialogue line has a voice, or a text and a duration',
	),
);

const sceneSound = v.strictObject({
	id,
	t: nonNegative,
	sound: str(/^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/),
	source: v.optional(v.picklist(SOUND_SOURCES), 'master'),
	volume: v.optional(nonNegative, 1),
	pitch: v.optional(pitch, 1),
	at: v.optional(v.union([v.literal('camera'), id]), 'camera'),
});

const zone = v.strictObject({
	id,
	name,
	boxes: v.pipe(v.array(v.strictObject({ x1: int, y1: int, z1: int, x2: int, y2: int, z2: int })), v.minLength(1)),
	detect: v.optional(v.picklist(['body', 'feet']), 'body'),
	enabled: flag(true),
	// entities absent = players only; types [] = every entity but Mapcraft's technical ones. Types and tag go into a selector, so they are checked.
	entities: v.optional(
		v.strictObject({
			types: v.array(str(/^#?[a-z0-9_.-]+:[a-z0-9_./-]+$/)),
			tag: opt(str(/^[A-Za-z0-9_.+-]+$/)),
		}),
	),
});

const cutscene = v.pipe(
	v.strictObject({
		id,
		name,
		description: v.optional(v.string(), ''),
		end: v.optional(
			v.variant('mode', [
				v.strictObject({ mode: v.literal('origin') }),
				v.strictObject({ mode: v.literal('last') }),
				v.strictObject({ mode: v.literal('point'), x: num, y: num, z: num, rx: num, ry: num }),
			]),
			{ mode: 'origin' },
		),
		camera: v.optional(
			v.strictObject({
				smooth: flag(false),
				keys: list(v.strictObject({ ...keyFields, cut: v.optional(v.boolean(), false) })),
			}),
			{ smooth: false, keys: [] },
		),
		actors: list(actor),
		events: list(event),
		dialogue: v.optional(v.array(dialogue)),
		sounds: v.optional(v.array(sceneSound)),
		start: v.optional(hook, {}),
		during: v.optional(hook, {}),
		end_hook: v.optional(hook, {}),
	}),
	v.check((value) => unique(value.actors) && unique(value.events) && unique(value.dialogue ?? []) && unique(value.sounds ?? [])),
	v.check((value) => (value.dialogue ?? []).every((d) => d.actor === undefined || value.actors.some((a) => a.id === d.actor)), 'A dialogue line names a missing actor'),
);

const npcCond = v.strictObject({ flag: str(FLAG_NAME), op: v.picklist(['eq', 'ne', 'lt', 'le', 'gt', 'ge']), value: int });
const npcEffect = v.variant('type', [
	v.strictObject({ type: v.literal('flag'), flag: str(FLAG_NAME), op: v.picklist(['set', 'add', 'remove']), value: int }),
	v.strictObject({ type: v.literal('flow'), flow: id }),
	v.strictObject({ type: v.literal('cutscene'), cutscene: id }),
]);
const npc = v.strictObject({
	id,
	name,
	skin: v.variant('type', [
		v.strictObject({ type: v.literal('player'), name: str(/^[A-Za-z0-9_]{1,16}$/, 'A player name is 1 to 16 of [A-Za-z0-9_]') }),
		v.strictObject({ type: v.literal('texture'), texture: str(nsId) }),
	]),
	x: num,
	y: num,
	z: num,
	rx: num,
	look: v.optional(v.boolean(), true),
	glow: v.optional(v.boolean(), true),
	// the talk in shot / reverse shot (the player watches a double through a camera), otherwise frozen with the chat
	cinematic: v.optional(v.boolean(), true),
	zone: v.optional(id),
	timbre: v.optional(str(/^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/)),
	entries: list(v.strictObject({ when: v.optional(npcCond), line: id })),
	// where the editor's graph draws the start node and each line; unset ones are laid out automatically
	start: v.optional(v.strictObject({ x: num, y: num })),
	lines: list(
		v.strictObject({
			id,
			x: v.optional(num),
			y: v.optional(num),
			speaker: v.optional(v.picklist(['npc', 'player']), 'npc'),
			text: name,
			voice: v.optional(soundPath),
			next: v.optional(id),
			choices: list(v.strictObject({ text: name, when: v.optional(npcCond), next: v.optional(id), effects: list(npcEffect) })),
			effects: list(npcEffect),
		}),
	),
});

function npcRefs(map: { npcs?: v.InferOutput<typeof npc>[]; zones: { id: number }[]; flags?: { name: string }[]; flows?: { id: number }[]; cutscenes: { id: number; actors: { id: number; npc?: number }[] }[] }): string | undefined {
	const npcs = map.npcs ?? [];
	if (!unique(npcs)) {
		return 'NPC ids must be unique';
	}
	for (const c of map.cutscenes) {
		const bad = c.actors.find((a) => a.npc !== undefined && !npcs.some((n) => n.id === a.npc));
		if (bad) {
			return 'Cutscene ' + c.id + ' actor ' + bad.id + ' names a missing NPC';
		}
	}
	for (const n of npcs) {
		const prefix = 'NPC ' + n.id;
		if (!unique(n.lines)) {
			return prefix + ' has two lines with the same id';
		}
		const hasLine = (line?: number) => line === undefined || n.lines.some((l) => l.id === line);
		if (n.zone !== undefined && !map.zones.some((z) => z.id === n.zone)) {
			return prefix + ' names a missing zone';
		}
		if (n.entries.some((e) => !hasLine(e.line))) {
			return prefix + ' has an entry naming a missing line';
		}
		for (const l of n.lines) {
			if (!hasLine(l.next) || l.choices.some((c) => !hasLine(c.next))) {
				return prefix + ' line ' + l.id + ' names a missing line';
			}
			const effects = [...l.effects, ...l.choices.flatMap((c) => c.effects)];
			const conds = l.choices.map((c) => c.when);
			for (const name of [...effects.flatMap((e) => (e.type === 'flag' ? [e.flag] : [])), ...conds.flatMap((c) => (c ? [c.flag] : []))]) {
				if (!(map.flags ?? []).some((f) => f.name === name)) {
					return prefix + ' line ' + l.id + ' names a missing flag ' + name;
				}
			}
			if (effects.some((e) => e.type === 'flow' && !(map.flows ?? []).some((f) => f.id === e.flow))) {
				return prefix + ' line ' + l.id + ' runs a missing flow';
			}
			if (effects.some((e) => e.type === 'cutscene' && !map.cutscenes.some((c) => c.id === e.cutscene))) {
				return prefix + ' line ' + l.id + ' runs a missing cutscene';
			}
		}
		if (n.entries.some((e) => e.when && !(map.flags ?? []).some((f) => f.name === e.when?.flag))) {
			return prefix + ' has an entry naming a missing flag';
		}
	}
}

const MapSchema = v.pipe(
	v.strictObject({
		version: v.literal(2, 'Unsupported map file version: expected "version: 2" (a version 1 map is not migrated: its music section became sounds)'),
		info: v.optional(v.strictObject({ name: v.string(), minecraftVersion: v.string() })),
		zones: v.optional(v.pipe(v.array(zone), v.check((value) => unique(value), 'Zone ids must be unique')), []),
		cutscenes: list(cutscene),
		rigs: v.optional(v.pipe(v.array(rig), v.check((value) => unique(value), 'Rig ids must be unique'))),
		sounds: v.optional(sounds, { settings: { mute_vanilla_music: false }, events: [], lists: [], areas: [] }),
		flags: v.optional(flagSchema),
		flows: v.optional(flowSchema),
		recipes: list(named),
		advancements: list(advancement),
		npcs: v.optional(v.array(npc)),
		advancement_settings: v.optional(v.strictObject({ hide_vanilla: bool })),
	}),
	v.check((value) => rigRefs(value), 'An actor names a missing rig, or a part its rig does not have (face parts must be item parts)'),
	v.rawCheck(({ dataset, addIssue }) => {
		const problem = dataset.typed ? (soundRefs(dataset.value) ?? advRefs(dataset.value.advancements) ?? npcRefs(dataset.value)) : undefined;
		if (problem) {
			addIssue({ message: problem });
		}
	}),
);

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

export const EYE_HEIGHT = 1.62;

export function parseMap(text: string): MapData {
	const lineCounter = new LineCounter();
	const doc = parseDocument(text, { lineCounter });
	const err = doc.errors[0];
	if (err) {
		throw new MapFileError(err.message.split('\n')[0], err.linePos?.[0].line);
	}
	const res = v.safeParse(MapSchema, doc.toJS());
	if (res.success) {
		return res.output;
	}
	const issue = res.issues[0];
	const path = (issue.path ?? []).map((p) => p.key as string | number);
	// A missing key has no node: report the closest parent that exists.
	let node: unknown;
	while (!isNode((node = doc.getIn(path, true))) && path.length) {
		path.pop();
	}
	const offset = isNode(node) ? node.range?.[0] : undefined;
	const where = path.length ? ` at "${path.join('.')}"` : '';
	throw new MapFileError(`${issue.message}${where}`, offset === undefined ? 1 : lineCounter.linePos(offset).line);
}

export function stringifyMap(data: MapData): string {
	return stringify(data);
}

interface MapFs {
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
