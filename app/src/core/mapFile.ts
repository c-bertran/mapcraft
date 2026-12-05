import { LineCounter, parseDocument, stringify, isNode } from 'yaml';
import * as v from 'valibot';

const FILE = 'mapcraft.yaml';

const name = v.pipe(v.string(), v.minLength(1));
const num = v.number();
// Ids are kept because the generated datapack names functions and scores after them.
const id = v.pipe(v.number(), v.integer(), v.minValue(1));
const list = <T extends v.GenericSchema>(item: T) => v.optional(v.array(item), []);
const named = v.strictObject({ name, data: v.record(v.string(), v.unknown()) });

const sound = v.strictObject({
	name,
	type: v.optional(v.picklist(['event', 'file'])),
	volume: v.optional(num),
	pitch: v.optional(num),
	weight: v.optional(num),
	stream: v.optional(v.boolean()),
	preload: v.optional(v.boolean()),
	attenuation_distance: v.optional(num),
});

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

const dialogue = v.strictObject({
	// actor: id of the actor who speaks the line; its face lips move for the duration
	id, t: num, speaker: v.optional(v.string()), actor: v.optional(id), text: v.string(), duration: v.pipe(num, v.minValue(0)),
	display: v.picklist(['subtitle', 'title', 'chat']),
});

const sceneSound = v.strictObject({
	id, t: v.pipe(num, v.minValue(0)),
	sound: v.pipe(v.string(), v.regex(/^([a-z0-9_.-]+:)?[a-z0-9_./-]+$/)),
	source: v.optional(v.picklist(["master", "music", "record", "weather", "block", "hostile", "neutral", "player", "ambient", "voice"]), "master"),
	volume: v.optional(v.pipe(num, v.minValue(0)), 1), pitch: v.optional(v.pipe(num, v.minValue(0.5), v.maxValue(2)), 1),
	at: v.optional(v.union([v.literal("camera"), id]), "camera"),
});

const MapSchema = v.pipe(v.strictObject({
	version: v.literal(1, 'Unsupported map file version: expected "version: 1"'),
	info: v.optional(v.strictObject({ name: v.string(), minecraftVersion: v.string() })),
	triggers: list(v.strictObject({
		id, name, onlyOnce: v.boolean(),
		x1: num, y1: num, z1: num, x2: num, y2: num, z2: num,
	})),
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
	music: list(v.strictObject({
		id, name,
		category: v.picklist(['none', 'ambient', 'block', 'hostile', 'master', 'music',
			'neutral', 'player', 'record', 'voice', 'weather']),
		replace: v.optional(v.boolean()),
		subtitle: v.optional(v.string()),
		duration: v.optional(num), // seconds, longest sound file; set on upload
		sounds: list(sound),
	})),
	recipes: list(named),
	advancements: list(named),
}), v.check((value) => rigRefs(value), 'An actor names a missing rig, or a part its rig does not have (face parts must be item parts)'));

export type MapData = v.InferOutput<typeof MapSchema>;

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

// v1 cutscenes: `points` at the feet, each with the duration to the next one, and `position` 0 (origin) / 1 (last).
const migrateCutscene = (c: Record<string, unknown>) => {
	if (Array.isArray(c.points) && !('keys' in c) && !('camera' in c)) {
		let t = 0;
		c.keys = c.points.map((p: Record<string, unknown>) => {
			const k = { t: Number(t.toFixed(4)), x: p?.x, y: typeof p?.y === 'number' ? Number((p.y + EYE_HEIGHT).toFixed(4)) : p?.y, z: p?.z, rx: p?.rx, ry: p?.ry, transition: p?.transition };
			t += Number(p?.duration) || 0;
			return k;
		});
		c.end = { mode: c.position === 1 ? 'last' : 'origin' };
		for (const k of ['points', 'position', 'duration', 'tag']) delete c[k];
	}
	if (!('camera' in c) && ('keys' in c || 'smooth' in c)) {
		c.camera = { smooth: c.smooth ?? false, keys: c.keys ?? [] };
		delete c.smooth;
		delete c.keys;
	}
	const tracks = [c.camera, ...(Array.isArray(c.actors) ? c.actors : [])];
	for (const track of tracks) {
		if (!track || typeof track !== 'object' || !Array.isArray(track.keys)) continue;
		for (const key of track.keys) {
			if (key && typeof key === 'object' && ['ease-in', 'ease-out', 'ease-in-out'].includes(key.transition)) {
				key.transition = key.transition.replaceAll('-', '_');
			}
		}
	}
};

export function parseMap(text: string): MapData {
	const lineCounter = new LineCounter();
	const doc = parseDocument(text, { lineCounter });
	const err = doc.errors[0];
	if (err) throw new MapFileError(err.message.split('\n')[0], err.linePos?.[0].line);

	const raw = doc.toJS();
	if (Array.isArray(raw?.cutscenes)) raw.cutscenes.forEach((c: unknown) => c && typeof c === 'object' && migrateCutscene(c as Record<string, unknown>));
	const res = v.safeParse(MapSchema, raw);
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
