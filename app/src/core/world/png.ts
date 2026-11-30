import { unzlibSync } from 'fflate';

/**
 * Decode a non-interlaced PNG to RGBA. Covers every colour type and bit depth up to 8, which is what block textures use.
 * Tiny images decode much faster here than through createImageBitmap + canvas.
 */
export function decodePng(bytes: Uint8Array): { width: number; height: number; rgba: Uint8Array } {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	if (view.getUint32(0) !== 0x89504e47) throw new Error('Not a PNG');
	let width = 0, height = 0, depth = 0, type = 0, palette: Uint8Array | undefined, alpha: Uint8Array | undefined;
	const data: Uint8Array[] = [];
	for (let offset = 8; offset + 8 <= bytes.length;) {
		const length = view.getUint32(offset), tag = view.getUint32(offset + 4), body = bytes.subarray(offset + 8, offset + 8 + length);
		if (tag === 0x49484452) { // IHDR
			width = view.getUint32(offset + 8); height = view.getUint32(offset + 12); depth = body[8]; type = body[9];
			if (body[12]) throw new Error('Interlaced PNG');
			if (depth > 8) throw new Error('16-bit PNG');
		} else if (tag === 0x504c5445) palette = body; // PLTE
		else if (tag === 0x74524e53) alpha = body; // tRNS
		else if (tag === 0x49444154) data.push(body); // IDAT
		else if (tag === 0x49454e44) break; // IEND
		offset += 12 + length;
	}
	const channels = [1, 0, 3, 1, 2, 0, 4][type];
	if (!channels || !width || !height) throw new Error('Unsupported PNG');
	let joined = data[0];
	if (data.length > 1) { joined = new Uint8Array(data.reduce((n, d) => n + d.length, 0)); let o = 0; for (const d of data) { joined.set(d, o); o += d.length; } }
	const stride = Math.ceil(width * channels * depth / 8), bpp = Math.max(1, channels * depth / 8);
	const raw = unzlibSync(joined, { out: new Uint8Array((stride + 1) * height) });
	const rows = new Uint8Array(stride * height);
	for (let y = 0; y < height; y++) {
		const filter = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride;
		for (let x = 0; x < stride; x++) {
			const a = x >= bpp ? rows[row + x - bpp] : 0, b = y ? rows[row - stride + x] : 0, c = x >= bpp && y ? rows[row - stride + x - bpp] : 0;
			let v = raw[src + x];
			if (filter === 1) v += a;
			else if (filter === 2) v += b;
			else if (filter === 3) v += (a + b) >> 1;
			else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
			rows[row + x] = v;
		}
	}
	const rgba = new Uint8Array(width * height * 4), max = (1 << depth) - 1;
	const sample = (y: number, i: number) => depth === 8 ? rows[y * stride + i] : (rows[y * stride + (i * depth >> 3)] >> (8 - depth - (i * depth & 7))) & max;
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
		const o = (y * width + x) * 4;
		if (type === 3) {
			const i = sample(y, x);
			rgba[o] = palette![i * 3]; rgba[o + 1] = palette![i * 3 + 1]; rgba[o + 2] = palette![i * 3 + 2]; rgba[o + 3] = alpha && i < alpha.length ? alpha[i] : 255;
		} else if (type === 0 || type === 4) {
			const g = sample(y, x * channels) * 255 / max;
			rgba[o] = rgba[o + 1] = rgba[o + 2] = g;
			rgba[o + 3] = type === 4 ? sample(y, x * 2 + 1) : 255;
		} else {
			for (let k = 0; k < channels; k++) rgba[o + k] = sample(y, x * channels + k);
			if (type === 2) rgba[o + 3] = 255;
		}
	}
	return { width, height, rgba };
}
