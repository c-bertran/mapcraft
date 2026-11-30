import { inflateSync } from 'fflate';

/** Index a single-disk ZIP32 jar. Local entries can use data descriptors. */
export function indexZip(bytes: Uint8Array) {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const u16 = (offset: number) => view.getUint16(offset, true);
	const u32 = (offset: number) => view.getUint32(offset, true);
	const decoder = new TextDecoder();
	let end = bytes.length - 22;
	const earliest = Math.max(0, end - 65535);
	while (end >= earliest && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)) end--;
	if (end < earliest) throw new Error('Missing ZIP central directory');
	if (u16(end + 4) || u16(end + 6) || u16(end + 8) !== u16(end + 10)) throw new Error('Unsupported multi-disk ZIP');
	const count = u16(end + 10), directory = u32(end + 16);
	if (directory + u32(end + 12) !== end) throw new Error('Invalid ZIP central directory');
	const entries = new Map<string, { local: number; size: number; full: number; method: number }>();
	let offset = directory;
	for (let i = 0; i < count; i++) {
		if (offset + 46 > end || u32(offset) !== 0x02014b50) throw new Error('Invalid ZIP entry');
		const length = u16(offset + 28), next = offset + 46 + length + u16(offset + 30) + u16(offset + 32);
		if (next > end) throw new Error('Invalid ZIP filename');
		if (u16(offset + 8) & 1) throw new Error('Unsupported encrypted ZIP');
		const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + length));
		entries.set(name, { local: u32(offset + 42), size: u32(offset + 20), full: u32(offset + 24), method: u16(offset + 10) });
		offset = next;
	}
	if (offset !== end) throw new Error('Invalid ZIP entry count');
	/** An entry still compressed: a view into the archive. */
	function entry(name: string): ZipEntry | undefined {
		const found = entries.get(name);
		if (!found) return;
		const { local, size, full, method } = found;
		if (local + 30 > directory || u32(local) !== 0x04034b50) throw new Error('Invalid ZIP local entry');
		const start = local + 30 + u16(local + 26) + u16(local + 28);
		if (start + size > directory) throw new Error('Truncated ZIP data');
		return { data: bytes.subarray(start, start + size), full, method };
	}
	return {
		get names() { return entries.keys(); },
		entry,
		read(name: string): Uint8Array | undefined {
			const found = entry(name);
			return found && unpackEntry(found);
		},
	};
}

export type ZipEntry = { data: Uint8Array; full: number; method: number };
export function unpackEntry({ data, full, method }: ZipEntry): Uint8Array {
	if (method === 0) return data;
	if (method === 8) return inflateSync(data, { out: new Uint8Array(full) });
	throw new Error(`Unsupported ZIP compression: ${method}`);
}
