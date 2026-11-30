export type State = { id: string; properties: Record<string, string> };
export type Section = { palette: State[]; indices?: Uint16Array };
export type Chunk = { sections: Map<number, Section>; top: Int16Array };

const utf8 = new TextDecoder();
const fixedSize = [0, 1, 2, 4, 8, 4, 8];

// Entries are padded to fit inside a big-endian 64-bit word. Read its halves
// as unsigned integers, including the occasional entry that crosses bit 32.
function unpack(data: DataView, count: number, bits: number) {
	const perWord = Math.floor(64 / bits);
	if (data.byteLength < Math.ceil(count / perWord) * 8) throw new Error('Truncated packed NBT array');
	const values = new Uint16Array(count);
	const mask = (1 << bits) - 1;
	for (let i = 0, offset = 0; i < count; offset += 8) {
		const high = data.getUint32(offset), low = data.getUint32(offset + 4);
		const end = Math.min(count, i + perWord);
		for (let shift = 0; i < end; i++, shift += bits) {
			let value = shift < 32 ? low >>> shift : high >>> (shift - 32);
			if (shift < 32 && shift + bits > 32) value |= high << (32 - shift);
			values[i] = value & mask;
		}
	}
	return values;
}

class Reader {
	bytes: Uint8Array;
	view: DataView;
	offset = 0;

	constructor(bytes: Uint8Array) {
		this.bytes = bytes;
		this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	}

	take(size: number) {
		const start = this.offset;
		if (size < 0 || size > this.bytes.length - start) throw new Error('Invalid NBT payload length');
		this.offset += size;
		return start;
	}

	byte() { return this.view.getUint8(this.take(1)); }
	int() { return this.view.getInt32(this.take(4)); }
	length() {
		const n = this.int();
		if (n < 0 || n > this.bytes.length) throw new Error('Invalid NBT array length');
		return n;
	}
	string() {
		const len = this.view.getUint16(this.take(2));
		const start = this.take(len);
		return utf8.decode(this.bytes.subarray(start, start + len));
	}
	longs() {
		const size = this.length() * 8;
		return new DataView(this.view.buffer, this.view.byteOffset + this.take(size), size);
	}
	list(read: (type: number) => void) {
		const type = this.byte(), n = this.length();
		if (n && !type) throw new Error('Invalid NBT list type');
		for (let i = 0; i < n; i++) read(type);
	}
	compound(read: (name: string, type: number) => void) {
		for (let type = this.byte(); type; type = this.byte()) read(this.string(), type);
	}

	skip(type: number, depth = 0) {
		if (depth > 128) throw new Error('NBT nesting limit exceeded');
		if (fixedSize[type]) this.take(fixedSize[type]);
		else if (type === 7 || type === 11 || type === 12) this.take(this.length() * (type === 7 ? 1 : type === 11 ? 4 : 8));
		else if (type === 8) this.take(this.view.getUint16(this.take(2)));
		else if (type === 9) {
			const item = this.byte(), n = this.length();
			if (fixedSize[item]) this.take(n * fixedSize[item]);
			else for (let i = 0; i < n; i++) this.skip(item, depth + 1);
		} else if (type === 10) {
			for (let tag = this.byte(); tag; tag = this.byte()) {
				this.take(this.view.getUint16(this.take(2)));
				this.skip(tag, depth + 1);
			}
		} else throw new Error(`Unknown NBT tag ${type}`);
	}

	state(type: number): State {
		const state: State = { id: '', properties: {} };
		if (type === 8) state.id = this.string();
		else if (type === 10) this.compound((name, tag) => {
			if (tag === 8 && (name === '' || name === 'id' || name === 'Name')) state.id = this.string();
			else if (tag === 10 && (name === 'Properties' || name === 'properties')) this.compound((key, value) => {
				if (value === 8) Object.defineProperty(state.properties, key, { value: this.string(), enumerable: true, configurable: true });
				else this.skip(value);
			});
			else this.skip(tag);
		});
		else this.skip(type);
		return state;
	}

	section(sections: Map<number, Section>) {
		let y = 0, data: DataView | undefined;
		const palette: State[] = [];
		this.compound((name, type) => {
			if (name === 'Y' && type === 1) y = this.view.getInt8(this.take(1));
			else if (name === 'block_states' && type === 10) this.compound((key, tag) => {
				if (key === 'palette' && tag === 9) this.list((entry) => palette.push(this.state(entry)));
				else if (key === 'data' && tag === 12) data = this.longs();
				else this.skip(tag);
			});
			else this.skip(type);
		});
		if (!palette.length) return;
		if (palette.length > 4096) throw new Error('Invalid section palette size');
		const indices = data && palette.length > 1 ? unpack(data, 4096, Math.max(4, Math.ceil(Math.log2(palette.length)))) : undefined;
		sections.set(y, { palette, indices });
	}
}

/** Reads only the fields used by the two world views. */
export function scanChunk(bytes: Uint8Array): Chunk | undefined {
	const reader = new Reader(bytes);
	if (reader.byte() !== 10) throw new Error('Expected a chunk NBT compound');
	reader.string();
	let status = '', minY = 0, heights: DataView | undefined;
	const sections = new Map<number, Section>();
	reader.compound((name, type) => {
		if (name === 'Status' && type === 8) status = reader.string();
		else if (name === 'yPos' && type === 3) minY = reader.int() * 16;
		else if (name === 'Heightmaps' && type === 10) reader.compound((key, tag) => {
			if (key === 'WORLD_SURFACE' && tag === 12) heights = reader.longs();
			else reader.skip(tag);
		});
		else if (name === 'sections' && type === 9) reader.list((tag) => {
			if (tag === 10) reader.section(sections);
			else reader.skip(tag);
		});
		else reader.skip(type);
	});
	if (status !== 'minecraft:full') return;
	const top = new Int16Array(256).fill(-32768);
	if (heights?.byteLength) {
		const values = unpack(heights, 256, 9);
		for (let i = 0; i < values.length; i++) if (values[i]) top[i] = minY + values[i] - 1;
	}
	return { top, sections };
}
