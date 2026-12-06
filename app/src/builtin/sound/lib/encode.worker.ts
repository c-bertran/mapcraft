// Encodes PCM to Ogg Vorbis off the UI thread (libvorbis in WASM).
import ogg from '@audio/encode-ogg';

self.onmessage = async (e: MessageEvent<{ channels: Float32Array[], sampleRate: number, quality: number }>) => {
	try {
		const { channels, sampleRate, quality } = e.data;
		const enc = await ogg({ sampleRate, channels: channels.length, quality });
		const parts: Uint8Array[] = [];
		const step = sampleRate; // one second per call keeps the WASM heap small
		for (let i = 0; i < channels[0].length; i += step) parts.push(enc.encode(channels.map((c) => c.subarray(i, i + step))));
		parts.push(enc.flush());
		const head = enc.head?.();
		enc.free();
		const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
		let o = 0;
		for (const p of parts) { out.set(p, o); o += p.length; }
		if (head) out.set(head, 0);
		(self as unknown as Worker).postMessage({ bytes: out }, [out.buffer]);
	} catch (err) {
		(self as unknown as Worker).postMessage({ error: String(err) });
	}
};
