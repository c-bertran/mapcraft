import { reactive, ref } from 'vue';
import { audioContext, decodeSound } from './audio';
import { drawVariant, type SoundEvent } from './model';

// One preview at a time, in the app only: volume and pitch as the game applies them (pitch changes speed, like playsound).
let source: AudioBufferSourceNode | undefined;
export const playing = reactive<{ path?: string, variant?: number, start: number, duration: number, loop: boolean }>({ start: 0, duration: 0, loop: false });
export const now = ref(0);
let raf = 0;
const tickNow = () => { now.value = audioContext().currentTime; raf = playing.path ? requestAnimationFrame(tickNow) : 0; };

export function stop(): void {
	source?.stop();
	source = undefined;
	playing.path = undefined;
	cancelAnimationFrame(raf);
}

/** Plays variant `index` of a sound (a random one by weight when omitted) from `at` (0..1); event variants have nothing to preview. */
export async function play(mapDir: string, e: SoundEvent, index?: number, loop = false, at = 0): Promise<void> {
	stop();
	const i = index ?? drawVariant(e.variants);
	const v = e.variants[i];
	if (v?.file === undefined) return;
	const ctx = audioContext();
	const buf = await decodeSound(mapDir, v.file);
	const gain = ctx.createGain();
	gain.gain.value = v.volume ?? 1;
	gain.connect(ctx.destination);
	const s = ctx.createBufferSource();
	s.buffer = buf;
	s.playbackRate.value = v.pitch ?? 1;
	s.loop = loop;
	s.connect(gain);
	s.onended = () => { if (source === s) stop(); };
	source = s;
	const rate = v.pitch ?? 1, offset = Math.min(Math.max(at, 0), 0.999) * buf.duration;
	Object.assign(playing, { path: e.path, variant: i, start: ctx.currentTime - offset / rate, duration: buf.duration / rate, loop });
	s.start(0, offset);
	tickNow();
}

export const toggle = (mapDir: string, e: SoundEvent, index?: number): Promise<void> =>
	playing.path === e.path && (index === undefined || playing.variant === index) ? Promise.resolve(stop()) : play(mapDir, e, index);

/** 0..1 through the playing sound, or undefined. */
export const progress = (path: string, variant?: number): number | undefined => {
	if (playing.path !== path || (variant !== undefined && playing.variant !== variant) || !playing.duration) return undefined;
	const t = (now.value - playing.start) / playing.duration;
	return playing.loop ? t % 1 : Math.min(1, t);
};
