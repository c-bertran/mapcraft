import { decodePng } from './png.ts';
import { blockTint } from './tints.ts';

type ZipReader = { read(path: string): Uint8Array | undefined };
export type Texture = { layer: number; average: number; opaque: boolean };
type Vec = [number, number, number];
type FaceName = 'down' | 'up' | 'north' | 'south' | 'west' | 'east';
type Face = { texture: string; uv?: number[]; rotation?: number; cullface?: FaceName; tintindex?: number };
type Element = {
	from: Vec;
	to: Vec;
	faces: Partial<Record<FaceName, Face>>;
	shade?: boolean;
	shade_direction_override?: FaceName;
	rotation?: { angle: number; axis: 'x' | 'y' | 'z'; origin: Vec; rescale?: boolean };
};
type Model = { parent?: string; elements?: Element[]; textures?: Record<string, string | { sprite: string }> };
type Variant = { model: string; x?: number; y?: number; uvlock?: boolean; weight?: number };
type When = { [key: string]: string | When[] };
type Definition = { variants?: Record<string, Variant | Variant[]>; multipart?: { when?: When; apply: Variant | Variant[] }[] };
type Choice = { model: number; weight: number };
type Rule = { when?: When; apply: Variant[]; choices?: Choice[] };
type Geometry = { vertices: Int16Array; dir: number; cull: number; shade: number; tinted: boolean; texture: string };
export type BakedModel = { quads: { geometry: Geometry; layer: number }[]; opaque: boolean; cube: boolean; top: Texture; tintedTop: boolean };
export type Baked = { definition(name: string): Rule[]; choices(rule: Rule): Choice[]; models: BakedModel[]; fluid: FluidModel };
export type FluidModel = (lava: boolean, amount: number) => BakedModel;
export type BakedState = { parts: BakedModel[][]; weights: number[][]; opaque: boolean; water: boolean; lava: boolean; amount: number; tint: number; topColor: number };

const directions: Vec[] = [[0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]];
const names: FaceName[] = ['down', 'up', 'north', 'south', 'west', 'east'];
const uAxes: Vec[] = [[1, 0, 0], [1, 0, 0], [-1, 0, 0], [1, 0, 0], [0, 0, 1], [0, 0, -1]];
const vAxes: Vec[] = [[0, 0, -1], [0, 0, 1], [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0]];
const shades = [128, 255, 204, 204, 153, 153];
const tintColors = [0xffffff, 0x91bd59, 0x77ab2f, 0x80a755, 0x619961, 0x3f76e4];
const missing = { layer: 0, average: 0x888888, opaque: false };
const wet = new Set(['minecraft:kelp', 'minecraft:kelp_plant', 'minecraft:seagrass', 'minecraft:tall_seagrass', 'minecraft:bubble_column']);
const TEXTURE = /^assets\/minecraft\/textures\/block\/[^/]+\.png$/;

const id = (name: string) => (name.includes(':') ? name : `minecraft:${name}`);
const dot = (p: Vec, q: Vec) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const shift = (p: Vec, by: number) => p.map((n) => n + by) as Vec;
const list = <T>(value: T | T[]) => (Array.isArray(value) ? value : [value]);

function rotate(p: Vec, axis: number, degrees: number, rescale = false): Vec {
	if (!degrees) {
		return p;
	}
	const a = (axis + 1) % 3;
	const b = (axis + 2) % 3;
	const rad = (degrees * Math.PI) / 180;
	const c = Math.cos(rad);
	const s = Math.sin(rad);
	const scale = rescale ? 1 / Math.abs(c) : 1;
	const q: Vec = [...p];
	q[a] = (c * p[a] - s * p[b]) * scale;
	q[b] = (s * p[a] + c * p[b]) * scale;
	return q;
}

function variantRotation(p: Vec, variant: Variant): Vec {
	return rotate(rotate(p, 0, -(variant.x ?? 0)), 1, -(variant.y ?? 0));
}

function rotatedDirection(dir: number, variant: Variant) {
	const n = variantRotation(directions[dir], variant);
	return directions.findIndex((d) => dot(n, d) > 0.99);
}

function geometry(element: Element, name: FaceName, face: Face, variant: Variant): Geometry {
	const dir = names.indexOf(name);
	const target = rotatedDirection(dir, variant);
	const normal = directions[dir];
	const u = uAxes[dir];
	const v = vAxes[dir];
	const lockU = variantRotation(u, variant);
	const lockV = variantRotation(v, variant);
	const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];
	const points = corners.map(([s, t]) => normal.map((n, i) => {
		const sign = n || u[i] * (2 * s - 1) || v[i] * (2 * t - 1);
		return sign > 0 ? element.to[i] : element.from[i];
	}) as Vec);
	const defaultUV = (p: Vec, axis: Vec) => dot(p, axis) + (axis.includes(-1) ? 16 : 0);
	const rect = face.uv ?? [defaultUV(points[0], u), defaultUV(points[0], v), defaultUV(points[2], u), defaultUV(points[2], v)];
	const vertices = new Int16Array(20);
	for (let i = 0; i < 4; i++) {
		let p = points[i];
		const r = element.rotation;
		if (r) {
			p = rotate(p.map((n, j) => n - r.origin[j]) as Vec, 'xyz'.indexOf(r.axis), r.angle, r.rescale).map((n, j) => n + r.origin[j]) as Vec;
		}
		p = shift(variantRotation(shift(p, -8), variant), 8);
		const [s, t] = corners[(i + 4 - (face.rotation ?? 0) / 90) % 4];
		let U = rect[s ? 2 : 0];
		let V = rect[t ? 3 : 1];
		if (variant.uvlock) {
			const x = U - 8;
			const y = V - 8;
			U = 8 + x * dot(lockU, uAxes[target]) + y * dot(lockV, uAxes[target]);
			V = 8 + x * dot(lockU, vAxes[target]) + y * dot(lockV, vAxes[target]);
		}
		vertices.set([...p, U, V].map((n) => Math.round(n * 16)), i * 5);
	}
	const shadeDir = element.shade_direction_override ? rotatedDirection(names.indexOf(element.shade_direction_override), variant) : target;
	return {
		vertices,
		dir: target,
		cull: face.cullface ? rotatedDirection(names.indexOf(face.cullface), variant) : -1,
		shade: element.shade === false ? 255 : shades[shadeDir],
		tinted: (face.tintindex ?? -1) >= 0,
		texture: face.texture,
	};
}

export function bakeTextures(zip: ZipReader & { names: Iterable<string> }) {
	const files = [...zip.names].filter((name) => TEXTURE.test(name));
	const pixels = new Uint8Array((files.length + 1) * 1024);
	const textures: Record<string, Texture> = {};
	for (let i = 0; i < 1024; i += 4) {
		pixels.set([136, 136, 136, 255], i);
	}
	files.forEach((name, i) => {
		let image;
		try {
			image = decodePng(zip.read(name)!);
		} catch {
			return;
		}
		const { width, rgba } = image;
		const layer = i + 1;
		const sum = [0, 0, 0];
		let total = 0;
		let opaque = true;
		for (let y = 0; y < 16; y++) {
			for (let x = 0; x < 16; x++) {
				const from = (((y * width) >> 4) * width + ((x * width) >> 4)) * 4;
				const alpha = rgba[from + 3];
				pixels.set(rgba.subarray(from, from + 4), layer * 1024 + (y * 16 + x) * 4);
				for (let k = 0; k < 3; k++) {
					sum[k] += rgba[from + k] * alpha;
				}
				total += alpha;
				if (alpha < 255) {
					opaque = false;
				}
			}
		}
		const [r, g, b] = sum.map((n) => Math.round(n / total));
		textures[`minecraft:block/${name.slice(32, -4)}`] = { layer, average: total ? (r << 16) | (g << 8) | b : missing.average, opaque };
	});
	return { pixels, textures };
}

export function bakeResources(zip: ZipReader, textures: Record<string, Texture>): Baked {
	const decoder = new TextDecoder();
	const merged = new Map<string, Model>();
	const models: BakedModel[] = [];
	const variants = new Map<string, number>();
	const shapes = new WeakMap<Element[], Map<string, Geometry[]>>();
	const definitions = new Map<string, Rule[]>();
	const fluids = new Map<string, BakedModel>();

	function json<T>(path: string): T | undefined {
		const data = zip.read(path);
		return data ? JSON.parse(decoder.decode(data)) : undefined;
	}

	function model(name: string, stack = new Set<string>()): Model {
		const normalized = id(name);
		const cached = merged.get(normalized);
		if (cached) {
			return cached;
		}
		if (stack.has(normalized)) {
			throw new Error(`Cyclic model parent: ${name}`);
		}
		stack.add(normalized);
		const [ns, path] = normalized.split(':');
		const raw = json<Model>(`assets/${ns}/models/${path}.json`) ?? {};
		const parent = raw.parent ? model(raw.parent, stack) : {};
		const resolved = { elements: raw.elements ?? parent.elements, textures: { ...parent.textures, ...raw.textures } };
		merged.set(normalized, resolved);
		return resolved;
	}

	function bake(variant: Variant) {
		const rotation = [variant.x || 0, variant.y || 0, !!variant.uvlock].join('/');
		const key = `${id(variant.model)}/${rotation}`;
		const cached = variants.get(key);
		if (cached !== undefined) {
			return cached;
		}
		const m = model(variant.model);
		const elements = m.elements ?? [];
		let rotations = shapes.get(elements);
		if (!rotations) {
			rotations = new Map();
			shapes.set(elements, rotations);
		}
		let faces = rotations.get(rotation);
		if (!faces) {
			faces = elements.flatMap((e) => Object.entries(e.faces ?? {}).map(([name, f]) => geometry(e, name as FaceName, f, variant)));
			rotations.set(rotation, faces);
		}
		const texture = (ref: string) => {
			const seen = new Set<string>();
			while (ref.startsWith('#') && !seen.has(ref)) {
				seen.add(ref);
				const value = m.textures?.[ref.slice(1)];
				ref = typeof value === 'string' ? value : (value?.sprite ?? '');
			}
			return textures[id(ref)] ?? missing;
		};
		let cube = false;
		let full = false;
		let offset = 0;
		for (const e of elements) {
			const count = Object.keys(e.faces ?? {}).length;
			if (!e.rotation && count === 6 && e.from.every((n) => n === 0) && e.to.every((n) => n === 16)) {
				cube = true;
				if (faces.slice(offset, offset + count).every((g) => texture(g.texture).opaque)) {
					full = true;
				}
			}
			offset += count;
		}
		const f = faces.find((g) => g.dir === 1) ?? faces[0];
		const quads = faces.map((g) => ({ geometry: g, layer: texture(g.texture).layer }));
		const index = models.push({ quads, opaque: full, cube, top: f ? texture(f.texture) : missing, tintedTop: f?.tinted ?? false }) - 1;
		variants.set(key, index);
		return index;
	}

	function definition(name: string) {
		let rules = definitions.get(name);
		if (rules) {
			return rules;
		}
		const [ns, path] = name.split(':');
		const d = json<Definition>(`assets/${ns}/blockstates/${path}.json`) ?? {};
		rules = [
			...Object.entries(d.variants ?? {}).map(([key, v]) => ({
				when: Object.fromEntries(key.split(',').filter(Boolean).map((pair) => pair.split('='))),
				apply: list(v),
			})),
			...(d.multipart ?? []).map((p) => ({ when: p.when, apply: list(p.apply) })),
		];
		definitions.set(name, rules);
		return rules;
	}

	const choices = (rule: Rule) => (rule.choices ??= rule.apply.map((v) => ({ model: bake(v), weight: v.weight || 1 })));
	const still = (name: string) => textures[id(`block/${name}_still`)] ?? missing;

	// Fluids have empty block models in the client jar: this one only carries the relief colour, the mesher draws them from `fluid`.
	for (const name of ['water', 'lava']) {
		const index = models.push({ quads: [], opaque: false, cube: false, top: still(name), tintedTop: name === 'water' }) - 1;
		definitions.set(id(name), [{ apply: [], choices: [{ model: index, weight: 1 }] }]);
	}

	const fluid: FluidModel = (lava, amount) => {
		const key = `${lava}/${amount}`;
		let m = fluids.get(key);
		if (!m) {
			const name = lava ? 'lava' : 'water';
			const top = still(name);
			const flow = textures[id(`block/${name}_flow`)] ?? top;
			const element: Element = { from: [0, 0, 0], to: [16, (amount * 16) / 9, 16], faces: {} };
			const quads = names.map((dir, i) => ({
				geometry: geometry(element, dir, { texture: '', cullface: dir, tintindex: lava ? -1 : 0 }, { model: '' }),
				layer: (i < 2 ? top : flow).layer,
			}));
			m = { quads, opaque: false, cube: false, top, tintedTop: !lava };
			fluids.set(key, m);
		}
		return m;
	};

	return { definition, choices, models, fluid };
}

function matches(when: When, props: Record<string, string>): boolean {
	return Object.entries(when).every(([k, condition]) => {
		if (Array.isArray(condition)) {
			return k === 'OR' ? condition.some((c) => matches(c, props)) : condition.every((c) => matches(c, props));
		}
		const invert = condition.startsWith('!');
		const options = (invert ? condition.slice(1) : condition).split('|');
		return options.includes(props[k]) !== invert;
	});
}

function multiply(rgb: number, tint: number) {
	const channel = (shiftBits: number) => Math.round((((rgb >>> shiftBits) & 255) * ((tint >>> shiftBits) & 255)) / 255);
	return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

// `defaults`: block id → its default state ("axis=y,..."). Since 26.x a chunk palette stores a block in its default
// state without any Properties, which would otherwise match no variant (a log then lay along x, stairs faced east).
export function makeResolver(resources: Baked, defaults: Record<string, string> = {}) {
	const cache = new Map<string, BakedState>();
	const parsed = new Map<string, Record<string, string>>();
	const defaultsOf = (name: string): Record<string, string> => {
		const known = parsed.get(name);
		if (known) {
			return known;
		}
		const d: Record<string, string> = Object.fromEntries((defaults[name] ?? '').split(',').filter(Boolean).map((pair) => pair.split('=')));
		parsed.set(name, d);
		return d;
	};
	return (name: string, given: Record<string, string>): BakedState => {
		const key = name + JSON.stringify(given);
		const previous = cache.get(key);
		if (previous) {
			return previous;
		}
		const properties = { ...defaultsOf(id(name)), ...given };
		const rules = resources.definition(id(name));
		let selected = rules.filter((r) => !r.when || matches(r.when, properties));
		if (!selected.length && !Object.keys(properties).length && rules.length) {
			selected = [rules[0]];
		}
		const picked = selected.map(resources.choices);
		const parts = picked.map((c) => c.map((x) => resources.models[x.model]));
		const weights = picked.map((c) => c.map((x) => x.weight));
		const top = parts[0]?.[0];
		const tintColor = blockTint(name);
		const full = id(name);
		const level = Number(properties.level ?? 0);
		const result = {
			parts,
			weights,
			tint: Math.max(0, tintColors.indexOf(tintColor)),
			water: full === 'minecraft:water' || properties.waterlogged === 'true' || wet.has(full),
			lava: full === 'minecraft:lava',
			amount: level >= 8 ? 8 : 8 - level,
			opaque: parts.some((p) => p.length && p.every((m) => m.opaque)),
			topColor: multiply(top?.top.average ?? missing.average, top?.tintedTop ? tintColor : 0xffffff),
		};
		cache.set(key, result);
		return result;
	};
}
