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

const MapSchema = v.strictObject({
	version: v.literal(1, 'Unsupported map file version: expected "version: 1"'),
	info: v.optional(v.strictObject({ name: v.string(), minecraftVersion: v.string() })),
	triggers: list(v.strictObject({
		id, name, onlyOnce: v.boolean(),
		x1: num, y1: num, z1: num, x2: num, y2: num, z2: num,
	})),
	// Camera keys: t in seconds from the start, x y z = the eyes, rx = yaw, ry = pitch; transition shapes the way to the next key.
	cutscenes: list(v.strictObject({
		id, name,
		description: v.optional(v.string(), ''),
		smooth: v.optional(v.boolean(), false),
		end: v.optional(v.variant('mode', [
			v.strictObject({ mode: v.literal('origin') }),
			v.strictObject({ mode: v.literal('last') }),
			v.strictObject({ mode: v.literal('point'), x: num, y: num, z: num, rx: num, ry: num }),
		]), { mode: 'origin' }),
		keys: list(v.strictObject({
			t: num, x: num, y: num, z: num, rx: num, ry: num, transition: v.string(),
		})),
	})),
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
});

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
	if (!Array.isArray(c.points) || 'keys' in c) return;
	let t = 0;
	c.keys = c.points.map((p: Record<string, unknown>) => {
		const k = { t: Number(t.toFixed(4)), x: p?.x, y: typeof p?.y === 'number' ? Number((p.y + EYE_HEIGHT).toFixed(4)) : p?.y, z: p?.z, rx: p?.rx, ry: p?.ry, transition: p?.transition };
		t += Number(p?.duration) || 0;
		return k;
	});
	c.end = { mode: c.position === 1 ? 'last' : 'origin' };
	for (const k of ['points', 'position', 'duration', 'tag']) delete c[k];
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
