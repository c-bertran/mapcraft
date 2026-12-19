import type { RigPart } from './interface';

/** The part of a Blockbench .bbmodel file this importer reads (https://www.blockbench.net/wiki/docs/bbmodel). */
type Vec = [number, number, number];
interface BbFace { uv?: number[]; texture?: number | null; rotation?: number }
export interface BbElement {
	uuid: string;
	type?: string;
	name?: string;
	from: Vec;
	to: Vec;
	origin?: Vec;
	rotation?: Vec;
	faces?: Record<string, BbFace>;
}
export interface BbGroup { uuid?: string; name: string; origin?: Vec; rotation?: Vec; children?: (string | BbGroup)[] }
export interface BbModel {
	resolution?: { width: number; height: number };
	elements?: BbElement[];
	groups?: BbGroup[];
	outliner?: (string | BbGroup)[];
	textures?: { source?: string }[];
	animations?: unknown[];
}
export interface BbResult { parts: RigPart[]; files: Record<string, string | Uint8Array>; warnings: string[] }

interface Bone { name: string; origin: Vec; rotation: Vec; cubes: BbElement[]; children: Bone[]; parent?: Bone }

const NS = 'mapcraft_rig';
const PIVOT_ITEM = 'minecraft:paper';
const EMPTY_ITEM = 'minecraft:air';
// Item model limits (minecraft.wiki/w/Model): coordinates -16..32, element rotation one axis, -45..45 in steps of 22.5.
const LOW = -16;
const HIGH = 32;
const MAX_ANGLE = 45;
const STEP = 22.5;
const AXES = ['x', 'y', 'z'] as const;
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;

export const slug = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

function decode(source: string | undefined): Uint8Array | undefined {
	const match = /^data:image\/png;base64,(.*)$/s.exec(source ?? '');
	if (!match) return undefined;
	return Uint8Array.from(atob(match[1]), (c) => c.charCodeAt(0));
}

function collect(model: BbModel): Bone[] {
	const cubes = new Map((model.elements ?? []).map((e) => [e.uuid, e]));
	const groups = new Map((model.groups ?? []).flatMap((g) => g.uuid ? [[g.uuid, g] as const] : []));
	const build = (g: BbGroup, parent?: Bone): Bone => {
		const bone: Bone = { name: g.name, origin: g.origin ?? [0, 0, 0], rotation: g.rotation ?? [0, 0, 0], cubes: [], children: [], parent };
		fill(bone, g.children ?? []);
		return bone;
	};
	const fill = (bone: Bone, items: (string | BbGroup)[]) => {
		for (const item of items) {
			const group = typeof item === 'string' ? groups.get(item) : item;
			const cube = typeof item === 'string' ? cubes.get(item) : undefined;
			if (cube) bone.cubes.push(cube);
			else if (group) bone.children.push(build(group, bone));
		}
	};
	const top: Bone = { name: 'root', origin: [0, 0, 0], rotation: [0, 0, 0], cubes: [], children: [] };
	fill(top, model.outliner ?? []);
	// Loose cubes become a "root" bone that the top-level groups hang from; without any, the groups are the roots.
	return top.cubes.length ? [top] : top.children.map((b) => Object.assign(b, { parent: undefined }));
}

const solid = (b: Bone): boolean => b.cubes.length > 0 || b.children.some(solid);

/** One axis, -45..45 in steps of 22.5: round to the nearest one and say so. */
function rotationOf(rot: Vec, where: string, warnings: string[]): { axis: 'x' | 'y' | 'z'; angle: number } | undefined {
	const used = rot.filter((a) => Math.abs(a) > 1e-6).length;
	if (!used) return undefined;
	const i = rot.reduce((best, a, j) => Math.abs(a) > Math.abs(rot[best]) ? j : best, 0);
	const angle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, Math.round(rot[i] / STEP) * STEP));
	if (used > 1 || Math.abs(angle - rot[i]) > 1e-6) {
		warnings.push(`${where}: rotation [${rot.join(', ')}] cannot be expressed, using ${AXES[i]} ${angle}`);
	}
	return angle ? { axis: AXES[i], angle } : undefined;
}

export function convertBbmodel(model: BbModel, rigName: string): BbResult {
	const rig = slug(rigName) || 'rig';
	const warnings: string[] = [];
	const files: Record<string, string | Uint8Array> = {};
	const json = (v: unknown) => JSON.stringify(v, null, '\t');
	const width = model.resolution?.width ?? 16;
	const height = model.resolution?.height ?? 16;

	const loaded = new Set<number>();
	(model.textures ?? []).forEach((t, i) => {
		const bytes = decode(t.source);
		if (bytes) {
			files[`assets/${NS}/textures/item/${rig}/${i}.png`] = bytes;
			loaded.add(i);
		} else {
			warnings.push(`texture ${i}: not an embedded PNG, skipped`);
		}
	});

	const ids = new Set<string>();
	const idOf = new Map<Bone, string>();
	const kept: Bone[] = [];
	const visit = (b: Bone) => {
		if (!solid(b)) return;
		const base = slug(b.name) || 'bone';
		let id = base;
		for (let n = 2; ids.has(id); n++) id = `${base}_${n}`;
		ids.add(id);
		idOf.set(b, id);
		kept.push(b);
		b.children.forEach(visit);
	};
	const roots = collect(model);
	roots.forEach(visit);

	const parts: RigPart[] = [];
	for (const bone of kept) {
		const id = idOf.get(bone)!;
		const pivot: Vec = [r4(bone.origin[0] / 16), r4(bone.origin[1] / 16), r4(bone.origin[2] / 16)];
		const part: RigPart = { id, item: bone.cubes.length ? PIVOT_ITEM : EMPTY_ITEM, pivot };
		const parent = bone.parent && idOf.get(bone.parent);
		if (parent) part.parent = parent;
		parts.push(part);
		if (!bone.cubes.length) continue;

		const reach = Math.max(...bone.cubes.flatMap((c) => [...c.from, ...c.to].map((v, i) => Math.abs(v - bone.origin[i % 3]))));
		const scale = reach > HIGH - 8 ? Math.ceil((reach / (HIGH - 8)) * 1e4) / 1e4 : 1;
		if (scale !== 1) warnings.push(`${id}: model scaled down by ${scale} to fit -16..32, part scale compensates`);
		const k = 1 / scale;
		const at = (v: number, i: number) => r4((v - bone.origin[i]) * k + 8);
		const point = (v: Vec): Vec => [at(v[0], 0), at(v[1], 1), at(v[2], 2)];
		if (reach * k + 8 > HIGH + 1e-6 || -reach * k + 8 < LOW - 1e-6) warnings.push(`${id}: coordinates out of range`);

		const bones = rotationOf(bone.rotation, `bone ${bone.name}`, warnings);
		if (bones && bone.children.length) warnings.push(`bone ${bone.name}: child bones are not rotated with it`);
		const used = new Set<number>();
		const elements = bone.cubes.map((cube) => {
			const label = `${bone.name}/${cube.name ?? cube.uuid}`;
			const own = rotationOf(cube.rotation ?? [0, 0, 0], label, warnings);
			if (own && bones) warnings.push(`${label}: cube and bone are both rotated, the bone rotation is dropped`);
			const rot = own ?? bones;
			const pivotOf: Vec = own ? (cube.origin ?? [0, 0, 0]) : bone.origin;
			const faces: Record<string, unknown> = {};
			for (const [dir, f] of Object.entries(cube.faces ?? {})) {
				if (typeof f.texture !== 'number') continue;
				used.add(f.texture);
				faces[dir] = {
					...(f.uv ? { uv: f.uv.map((u, j) => r4(u * 16 / (j % 2 ? height : width))) } : {}),
					texture: `#${f.texture}`,
					...(f.rotation ? { rotation: f.rotation } : {}),
				};
			}
			return {
				...(cube.name ? { name: cube.name } : {}),
				from: point(cube.from),
				to: point(cube.to),
				...(rot ? { rotation: { origin: point(pivotOf), axis: rot.axis, angle: rot.angle } } : {}),
				faces,
			};
		});
		const textures: Record<string, string> = {};
		for (const n of [...used].filter((t) => loaded.has(t))) textures[n] = `${NS}:item/${rig}/${n}`;
		const first = Object.values(textures)[0];
		if (first) textures.particle = first;
		files[`assets/${NS}/models/item/${rig}/${id}.json`] = json({ textures, elements });
		files[`assets/${NS}/items/${rig}/${id}.json`] = json({ model: { type: 'minecraft:model', model: `${NS}:item/${rig}/${id}` } });
		part.model = `${NS}:${rig}/${id}`;
		// An item is drawn around its centre (8 8 8 of the model), so the pivot sits at the centre and the offset pulls it back.
		part.offset = [r4(-scale / 2), r4(-scale / 2), r4(-scale / 2)];
		part.scale = [scale, scale, scale];
	}
	if (!parts.length) warnings.push('no cube found');
	return { parts, files, warnings };
}
