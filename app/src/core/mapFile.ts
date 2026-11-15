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
	cutscenes: list(v.strictObject({
		id, name,
		tag: v.optional(v.string(), ''),
		description: v.optional(v.string(), ''),
		duration: num,
		position: num,
		points: list(v.strictObject({
			x: num, y: num, z: num, rx: num, ry: num, duration: num, transition: v.string(),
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
