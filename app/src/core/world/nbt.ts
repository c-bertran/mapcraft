export type State = { id: string; properties: Record<string, string> };
export type Section = { palette: State[]; data?: DataView; bits: number; indices?: Uint16Array };
export type Chunk = { sections: Map<number, Section>; top: Int16Array };

const utf8 = new TextDecoder();
const fixedSize = [0, 1, 2, 4, 8, 4, 8];

const wordSize = (bits: number) => Math.floor(64 / bits);

// Entries are padded to fit inside a big-endian 64-bit word; one may cross bit 32, between the two halves.
function extract(data: DataView, offset: number, shift: number, bits: number) {
	const high = data.getUint32(offset);
	const low = data.getUint32(offset + 4);
	let value = shift < 32 ? low >>> shift : high >>> (shift - 32);
	if (shift < 32 && shift + bits > 32) {
		value |= high << (32 - shift);
	}
	return value & ((1 << bits) - 1);
}

function check(data: DataView, count: number, bits: number) {
	if (data.byteLength < Math.ceil(count / wordSize(bits)) * 8) {
		throw new Error('Truncated packed NBT array');
	}
}

function unpack(data: DataView, count: number, bits: number) {
	check(data, count, bits);
	const values = new Uint16Array(count);
	for (let i = 0; i < count; i++) {
		values[i] = sectionValueOf(data, bits, i);
	}
	return values;
}

function sectionValueOf(data: DataView, bits: number, index: number) {
	const perWord = wordSize(bits);
	return extract(data, Math.floor(index / perWord) * 8, (index % perWord) * bits, bits);
}

export function sectionIndices(section: Section) {
	if (!section.indices && section.data) {
		section.indices = unpack(section.data, 4096, section.bits);
	}
	return section.indices;
}

export function sectionValue(section: Section, index: number) {
	if (section.indices) {
		return section.indices[index];
	}
	return section.data ? sectionValueOf(section.data, section.bits, index) : 0;
}

type Handlers = Record<string, [type: number, read: () => void]>;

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
		if (size < 0 || size > this.bytes.length - start) {
			throw new Error('Invalid NBT payload length');
		}
		this.offset += size;
		return start;
	}

	byte() {
		return this.view.getUint8(this.take(1));
	}

	int() {
		return this.view.getInt32(this.take(4));
	}

	length() {
		const n = this.int();
		if (n < 0 || n > this.bytes.length) {
			throw new Error('Invalid NBT array length');
		}
		return n;
	}

	skipString() {
		this.take(this.view.getUint16(this.take(2)));
	}

	string() {
		const len = this.view.getUint16(this.take(2));
		const start = this.take(len);
		const bytes = this.bytes.subarray(start, start + len);
		if (len < 64 && bytes.every((c) => c < 128)) {
			return String.fromCharCode(...bytes);
		}
		return utf8.decode(bytes);
	}

	longs() {
		const size = this.length() * 8;
		return new DataView(this.view.buffer, this.view.byteOffset + this.take(size), size);
	}

	list(read: (type: number) => void) {
		const type = this.byte();
		const n = this.length();
		if (n && !type) {
			throw new Error('Invalid NBT list type');
		}
		for (let i = 0; i < n; i++) {
			read(type);
		}
	}

	compound(read: (name: string, type: number) => void) {
		for (let type = this.byte(); type; type = this.byte()) {
			read(this.string(), type);
		}
	}

	fields(handlers: Handlers) {
		this.compound((name, type) => {
			const handler = Object.hasOwn(handlers, name) ? handlers[name] : undefined;
			if (handler?.[0] === type) {
				handler[1]();
			} else {
				this.skip(type);
			}
		});
	}

	skip(type: number, depth = 0) {
		if (depth > 128) {
			throw new Error('NBT nesting limit exceeded');
		}
		if (fixedSize[type]) {
			this.take(fixedSize[type]);
		} else if (type === 7 || type === 11 || type === 12) {
			this.take(this.length() * { 7: 1, 11: 4, 12: 8 }[type]);
		} else if (type === 8) {
			this.skipString();
		} else if (type === 9) {
			const item = this.byte();
			const n = this.length();
			if (fixedSize[item]) {
				this.take(n * fixedSize[item]);
			} else {
				for (let i = 0; i < n; i++) {
					this.skip(item, depth + 1);
				}
			}
		} else if (type === 10) {
			for (let tag = this.byte(); tag; tag = this.byte()) {
				this.skipString();
				this.skip(tag, depth + 1);
			}
		} else {
			throw new Error(`Unknown NBT tag ${type}`);
		}
	}

	state(type: number): State {
		const state: State = { id: '', properties: {} };
		const readId = (): Handlers[string] => [8, () => (state.id = this.string())];
		if (type === 8) {
			state.id = this.string();
		} else if (type === 10) {
			const properties: Handlers[string] = [10, () => this.compound((key, value) => {
				if (value !== 8) {
					this.skip(value);
				} else if (key === '__proto__') {
					this.string();
				} else {
					state.properties[key] = this.string();
				}
			})];
			this.fields({ '': readId(), id: readId(), Name: readId(), Properties: properties, properties });
		} else {
			this.skip(type);
		}
		return state;
	}

	section(sections: Map<number, Section>) {
		let y = 0;
		let data: DataView | undefined;
		const palette: State[] = [];
		this.fields({
			Y: [1, () => (y = this.view.getInt8(this.take(1)))],
			block_states: [10, () => this.fields({
				palette: [9, () => this.list((entry) => palette.push(this.state(entry)))],
				data: [12, () => (data = this.longs())],
			})],
		});
		if (!palette.length) {
			return;
		}
		if (palette.length > 4096) {
			throw new Error('Invalid section palette size');
		}
		const bits = Math.max(4, Math.ceil(Math.log2(palette.length)));
		if (!data || palette.length < 2) {
			sections.set(y, { palette, bits });
			return;
		}
		check(data, 4096, bits);
		const copy = new Uint8Array(data.byteLength);
		copy.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
		sections.set(y, { palette, bits, data: new DataView(copy.buffer) });
	}
}

export function scanChunk(bytes: Uint8Array): Chunk | undefined {
	const reader = new Reader(bytes);
	if (reader.byte() !== 10) {
		throw new Error('Expected a chunk NBT compound');
	}
	reader.string();
	let status = '';
	let minY = 0;
	let heights: DataView | undefined;
	const sections = new Map<number, Section>();
	const readStatus: Handlers[string] = [8, () => (status = reader.string())];
	reader.fields({
		status: readStatus,
		Status: readStatus, // 26.4 renamed Status to status; chunks not rewritten yet keep the old key
		yPos: [3, () => (minY = reader.int() * 16)],
		Heightmaps: [10, () => reader.fields({ WORLD_SURFACE: [12, () => (heights = reader.longs())] })],
		sections: [9, () => reader.list((tag) => (tag === 10 ? reader.section(sections) : reader.skip(tag)))],
	});
	if (status !== 'minecraft:full') {
		return;
	}
	const top = new Int16Array(256).fill(-32768);
	if (heights?.byteLength) {
		const values = unpack(heights, 256, 9);
		for (let i = 0; i < values.length; i++) {
			if (values[i]) {
				top[i] = minY + values[i] - 1;
			}
		}
	}
	return { top, sections };
}
