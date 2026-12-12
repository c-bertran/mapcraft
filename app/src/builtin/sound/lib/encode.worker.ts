import ogg from '@audio/encode-ogg';

type Job = { channels: Float32Array[], sampleRate: number, quality: number };
const post = (message: unknown, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(message, transfer);

self.onmessage = async (e: MessageEvent<Job>) => {
	try {
		const { channels, sampleRate, quality } = e.data;
		const enc = await ogg({ sampleRate, channels: channels.length, quality });
		const parts: Uint8Array[] = [];
		for (let i = 0; i < channels[0].length; i += sampleRate) {
			parts.push(enc.encode(channels.map((c) => c.subarray(i, i + sampleRate))));
		}
		parts.push(enc.flush());
		const head = enc.head?.();
		enc.free();
		const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
		let offset = 0;
		for (const p of parts) {
			out.set(p, offset);
			offset += p.length;
		}
		if (head) {
			out.set(head, 0);
		}
		post({ bytes: out }, [out.buffer]);
	} catch (err) {
		post({ error: String(err) });
	}
};
