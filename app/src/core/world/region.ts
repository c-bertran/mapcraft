import { NbtRegion } from 'deepslate/nbt';
import type { NbtCompound, NbtLongArray } from 'deepslate/nbt';

export type Bounds = { x0: number; z0: number; x1: number; z1: number };
export type Surface = { x0: number; z0: number; w: number; h: number; top: Int16Array; block: string[] };
export type Block = { x: number; y: number; z: number; id: string; properties: Record<string, string> };

// Packed entries never cross a long boundary, including the unused high bits.
function packed(data: NbtLongArray, index: number, bits: number): number {
	const perLong = Math.floor(64 / bits);
	const value = BigInt.asUintN(64, data.get(Math.floor(index / perLong))?.toBigInt() ?? 0n);
	return Number((value >> BigInt((index % perLong) * bits)) & ((1n << BigInt(bits)) - 1n));
}

function blockStates(states: NbtCompound) {
	const palette = states.getList('palette').getItems().map((state) => {
		if (state.isString()) return { id: state.getAsString(), properties: {} as Record<string, string> };
		if (!state.isCompound()) return { id: '', properties: {} as Record<string, string> };
		const properties = state.hasCompound('properties') ? state.getCompound('properties') : state.getCompound('Properties');
		return { id: state.getString('') || state.getString('id') || state.getString('Name'), properties: properties.map((key, value) => [key, value.getAsString()]) };
	});
	const data = states.getLongArray('data');
	const bits = Math.max(4, Math.ceil(Math.log2(palette.length)));
	return (index: number) => palette.length ? palette[palette.length === 1 ? 0 : packed(data, index, bits)] : undefined;
}

function validateBounds({ x0, z0, x1, z1 }: Bounds) {
	if (![x0, z0, x1, z1].every(Number.isInteger) || x1 < x0 || z1 < z0 ||
		Math.floor(x0 / 512) !== Math.floor(x1 / 512) || Math.floor(z0 / 512) !== Math.floor(z1 / 512)) {
		throw new Error('Surface bounds must be inside one region');
	}
}

/** Read one region over inclusive world-coordinate bounds. Bounds must lie inside that region. */
export function surface(bytes: Uint8Array, { x0, z0, x1, z1 }: Bounds): Surface {
	const w = x1 - x0 + 1, h = z1 - z0 + 1;
	validateBounds({ x0, z0, x1, z1 });
	const top = new Int16Array(w * h).fill(-32768);
	const block = Array<string>(w * h).fill('');
	const region = NbtRegion.read(bytes);
	for (let cz = Math.floor(z0 / 16); cz <= Math.floor(z1 / 16); cz++) {
		for (let cx = Math.floor(x0 / 16); cx <= Math.floor(x1 / 16); cx++) {
			const chunk = region.findChunk(cx, cz);
			if (!chunk) continue;
			if (chunk.compression < 1 || chunk.compression > 3) throw new Error(`Unsupported compression: ${chunk.compression}`);
			const root = chunk.getRoot();
			if (root.getString('Status') !== 'minecraft:full') continue;
			const heights = root.getCompound('Heightmaps').getLongArray('WORLD_SURFACE');
			if (!heights.length) continue;
			const minY = root.getNumber('yPos') * 16;
			const sections = new Map(root.getList('sections', 10).getItems().map((section) => [section.getNumber('Y'), section]));
			const decoders = new Map([...sections].map(([y, section]) => [y, blockStates(section.getCompound('block_states'))]));
			for (let z = Math.max(z0, cz * 16); z <= Math.min(z1, cz * 16 + 15); z++) {
				for (let x = Math.max(x0, cx * 16); x <= Math.min(x1, cx * 16 + 15); x++) {
					const lx = x & 15, lz = z & 15;
					const height = packed(heights, lz * 16 + lx, 9);
					if (height === 0) continue;
					const y = height - 1 + minY;
					const name = decoders.get(Math.floor(y / 16))?.((y & 15) * 256 + lz * 16 + lx)?.id;
					if (!name) continue;
					const i = (z - z0) * w + x - x0;
					top[i] = y;
					block[i] = name;
				}
			}
		}
	}
	return { x0, z0, w, h, top, block };
}

/** Read non-air blocks in inclusive world-coordinate bounds within one region. */
export function blocks(bytes: Uint8Array, bounds: Bounds, { y0, y1 }: { y0: number; y1: number }): Block[] {
	validateBounds(bounds);
	if (![y0, y1].every(Number.isInteger) || y1 < y0) throw new Error('Invalid block Y range');
	const result: Block[] = [];
	const region = NbtRegion.read(bytes);
	for (let cz = Math.floor(bounds.z0 / 16); cz <= Math.floor(bounds.z1 / 16); cz++) {
		for (let cx = Math.floor(bounds.x0 / 16); cx <= Math.floor(bounds.x1 / 16); cx++) {
			const chunk = region.findChunk(cx, cz);
			if (!chunk) continue;
			if (chunk.compression < 1 || chunk.compression > 3) throw new Error(`Unsupported compression: ${chunk.compression}`);
			const root = chunk.getRoot();
			if (root.getString('Status') !== 'minecraft:full') continue;
			for (const section of root.getList('sections', 10).getItems()) {
				const sy = section.getNumber('Y') * 16;
				if (sy > y1 || sy + 15 < y0) continue;
				const stateAt = blockStates(section.getCompound('block_states'));
				for (let y = Math.max(y0, sy); y <= Math.min(y1, sy + 15); y++) {
					for (let z = Math.max(bounds.z0, cz * 16); z <= Math.min(bounds.z1, cz * 16 + 15); z++) {
						for (let x = Math.max(bounds.x0, cx * 16); x <= Math.min(bounds.x1, cx * 16 + 15); x++) {
							const state = stateAt((y & 15) * 256 + (z & 15) * 16 + (x & 15));
							if (state?.id && !['minecraft:air', 'minecraft:cave_air', 'minecraft:void_air'].includes(state.id)) result.push({ x, y, z, ...state });
						}
					}
				}
			}
		}
	}
	return result;
}
