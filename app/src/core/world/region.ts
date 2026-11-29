import { NbtRegion } from 'deepslate/nbt';
import type { NbtLongArray } from 'deepslate/nbt';

export type Bounds = { x0: number; z0: number; x1: number; z1: number };
export type Surface = { x0: number; z0: number; w: number; h: number; top: Int16Array; block: string[] };

// Packed entries never cross a long boundary, including the unused high bits.
function packed(data: NbtLongArray, index: number, bits: number): number {
	const perLong = Math.floor(64 / bits);
	const value = BigInt.asUintN(64, data.get(Math.floor(index / perLong))?.toBigInt() ?? 0n);
	return Number((value >> BigInt((index % perLong) * bits)) & ((1n << BigInt(bits)) - 1n));
}

/** Read one region over inclusive world-coordinate bounds. Bounds must lie inside that region. */
export function surface(bytes: Uint8Array, { x0, z0, x1, z1 }: Bounds): Surface {
	const w = x1 - x0 + 1, h = z1 - z0 + 1;
	if (![x0, z0, x1, z1].every(Number.isInteger) || w < 1 || h < 1 ||
		Math.floor(x0 / 512) !== Math.floor(x1 / 512) || Math.floor(z0 / 512) !== Math.floor(z1 / 512)) {
		throw new Error('Surface bounds must be inside one region');
	}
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
			for (let z = Math.max(z0, cz * 16); z <= Math.min(z1, cz * 16 + 15); z++) {
				for (let x = Math.max(x0, cx * 16); x <= Math.min(x1, cx * 16 + 15); x++) {
					const lx = x & 15, lz = z & 15;
					const height = packed(heights, lz * 16 + lx, 9);
					if (height === 0) continue;
					const y = height - 1 + minY;
					const states = sections.get(Math.floor(y / 16))?.getCompound('block_states');
					if (!states) continue;
					const palette = states.getList('palette');
					if (!palette.length) continue;
					const bits = Math.max(4, Math.ceil(Math.log2(palette.length)));
					const entry = palette.length === 1 ? 0 : packed(states.getLongArray('data'), (y & 15) * 256 + lz * 16 + lx, bits);
					// 26.x: a list of bare ids, or a mixed list (bare ids wrapped under the "" key, others {id, properties}); older: {Name, Properties}
					const state = palette.get(entry);
					const name = state?.isString() ? state.getAsString()
						: state?.isCompound() ? state.getString('') || state.getString('id') || state.getString('Name') : undefined;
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
