import type { RigPart } from './interface';

/** The part of a Blockbench .bbmodel file this importer reads (https://www.blockbench.net/wiki/docs/bbmodel). */
type Vec = [number, number, number];
interface Cube { uuid: string; name?: string; from: Vec; to: Vec; origin?: Vec; rotation?: Vec; faces?: Record<string, { uv?: number[]; texture?: number | null; rotation?: number }> }
interface Group { uuid?: string; name: string; origin?: Vec; rotation?: Vec; children?: (string | Group)[] }
export interface BbModel { resolution?: { width: number; height: number }; elements?: Cube[]; groups?: Group[]; outliner?: (string | Group)[]; textures?: { source?: string }[]; animations?: unknown[] }
export interface BbResult { parts: RigPart[]; files: Record<string, string | Uint8Array>; warnings: string[] }

const NS = 'mapcraft_rig';
const ZERO: Vec = [0, 0, 0];
const r4 = (n: number) => Math.round(n * 1e4) / 1e4;
const v3 = (f: (axis: number) => number): Vec => [f(0), f(1), f(2)];
const isCube = (i: Cube | Group): i is Cube => 'from' in i;
const isGroup = (i: Cube | Group): i is Group => !isCube(i);
export const slug = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/** An item model allows one axis, -45..45 in steps of 22.5: round to the nearest one and say so. */
function rotationOf(rot: Vec, where: string, warnings: string[]) {
	const i = rot.reduce((best, a, j) => Math.abs(a) > Math.abs(rot[best]) ? j : best, 0);
	const angle = Math.max(-45, Math.min(45, Math.round(rot[i] / 22.5) * 22.5));
	if (rot.some((a, j) => j !== i && Math.abs(a) > 1e-6) || Math.abs(angle - rot[i]) > 1e-6) warnings.push(`${where}: rotation [${rot.join(', ')}] cannot be expressed, using ${'xyz'[i]} ${angle}`);
	return angle ? { axis: 'xyz'[i], angle } : undefined;
}

export function convertBbmodel(model: BbModel, rigName: string): BbResult {
	const rig = slug(rigName) || 'rig';
	const { width, height } = model.resolution ?? { width: 16, height: 16 };
	const { parts, files, warnings }: BbResult = { parts: [], files: {}, warnings: [] };
	const pngPath = (i: number) => `assets/${NS}/textures/item/${rig}/${i}.png`;
	(model.textures ?? []).forEach((t, i) => {
		const png = /^data:image\/png;base64,(.*)$/s.exec(t.source ?? '');
		if (png) files[pngPath(i)] = Uint8Array.from(atob(png[1]), (c) => c.charCodeAt(0));
		else warnings.push(`texture ${i}: not an embedded PNG, skipped`);
	});
	const byId = new Map([...(model.groups ?? []), ...(model.elements ?? [])].flatMap((x) => x.uuid ? [[x.uuid, x] as const] : [])); // a cube wins over a group with the same uuid
	const kids = (g: Group) => (g.children ?? []).map((i) => typeof i === 'string' ? byId.get(i) : i).filter((i) => i !== undefined);
	const solid = (g: Group): boolean => kids(g).some((i) => isCube(i) || solid(i));
	const bone = (g: Group, parent?: string) => {
		if (!solid(g)) return;
		const cubes = kids(g).filter(isCube), groups = kids(g).filter(isGroup);
		const origin = g.origin ?? ZERO;
		const base = slug(g.name) || 'bone';
		let id = base;
		for (let n = 2; parts.some((p) => p.id === id); n++) id = `${base}_${n}`;
		const part: RigPart = { id, item: cubes.length ? 'minecraft:paper' : 'minecraft:air', pivot: v3((a) => r4(origin[a] / 16)), ...(parent ? { parent } : {}) };
		parts.push(part);
		if (cubes.length) {
			// Coordinates are (e - pivot) / scale + 8, so a scale above 1 fits the bone in -16..32; the part scale gives the size back.
			const reach = Math.max(...cubes.flatMap((c) => [...c.from, ...c.to].map((v, i) => Math.abs(v - origin[i % 3]))));
			const scale = reach > 24 ? Math.ceil((reach / 24) * 1e4) / 1e4 : 1;
			if (scale !== 1) warnings.push(`${id}: model scaled down by ${scale} to fit -16..32, part scale compensates`);
			const point = (v: Vec) => v3((a) => r4((v[a] - origin[a]) / scale + 8));
			const boneRot = rotationOf(g.rotation ?? ZERO, `bone ${g.name}`, warnings);
			if (boneRot && groups.length) warnings.push(`bone ${g.name}: child bones are not rotated with it`);
			const textures: Record<string, string> = {};
			const elements = cubes.map((cube) => {
				const label = `${g.name}/${cube.name ?? cube.uuid}`;
				const own = rotationOf(cube.rotation ?? ZERO, label, warnings);
				if (own && boneRot) warnings.push(`${label}: cube and bone are both rotated, the bone rotation is dropped`);
				const faces: Record<string, unknown> = {};
				for (const [dir, f] of Object.entries(cube.faces ?? {})) {
					if (typeof f.texture !== 'number') continue;
					if (pngPath(f.texture) in files) textures[f.texture] = `${NS}:item/${rig}/${f.texture}`;
					faces[dir] = { ...(f.uv ? { uv: f.uv.map((u, j) => r4(u * 16 / (j % 2 ? height : width))) } : {}), texture: `#${f.texture}`, ...(f.rotation ? { rotation: f.rotation } : {}) };
				}
				const rot = own ?? boneRot;
				return { ...(cube.name ? { name: cube.name } : {}), from: point(cube.from), to: point(cube.to), ...(rot ? { rotation: { origin: point(own ? (cube.origin ?? ZERO) : origin), ...rot } } : {}), faces };
			});
			files[`assets/${NS}/models/item/${rig}/${id}.json`] = JSON.stringify({ textures: { ...textures, particle: Object.values(textures)[0] }, elements }, null, '\t');
			files[`assets/${NS}/items/${rig}/${id}.json`] = JSON.stringify({ model: { type: 'minecraft:model', model: `${NS}:item/${rig}/${id}` } }, null, '\t');
			// An item is drawn around its centre (8 8 8 of the model), so the pivot sits at the centre and the offset pulls it back.
			Object.assign(part, { model: `${NS}:${rig}/${id}`, offset: v3(() => r4(-scale / 2)), scale: v3(() => scale) });
		}
		for (const child of groups) bone(child, id);
	};
	// Loose cubes at the top become a "root" bone that the top-level groups hang from; without any, the groups are the roots.
	const top: Group = { name: 'root', children: model.outliner };
	if (kids(top).some(isCube)) bone(top);
	else for (const g of kids(top).filter(isGroup)) bone(g);
	if (!parts.length) warnings.push('no cube found');
	return { parts, files, warnings };
}
