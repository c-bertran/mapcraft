<template>
	<svg class="snd-wave" :viewBox="`0 0 ${bars.length} 100`" preserveAspectRatio="none" aria-hidden="true" @pointerdown="seek">
		<rect v-for="(p, i) in bars" :key="i" :x="i + 0.15" :y="50 - Math.max(1.5, p * 48)" width="0.7" :height="Math.max(3, p * 96)" :class="{ played: at !== undefined && i / bars.length < at }" />
		<line v-if="at !== undefined" :x1="at * bars.length" :x2="at * bars.length" y1="0" y2="100" class="head" />
	</svg>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { decodeSound, peaks } from '../lib/audio';
import { progress } from '../lib/player';
import { mapDir } from '../lib/state';

// Waveform of one file, with the playhead while that sound plays. A file the webview cannot decode shows a flat bar.
const props = withDefaults(defineProps<{ file?: string, path: string, variant?: number, n?: number }>(), { n: 60 });
const bars = ref<number[]>([]);
watch(() => [props.file, props.n], async () => {
	bars.value = Array(props.n).fill(0);
	if (props.file === undefined) return;
	const file = props.file;
	const b = await decodeSound(mapDir.value, file).then((buf) => peaks(buf, props.n)).catch(() => undefined);
	if (b && props.file === file) bars.value = b;
}, { immediate: true });
const at = computed(() => progress(props.path, props.variant));
const emit = defineEmits<{ seek: [at: number] }>();
const seek = (ev: PointerEvent) => { const r = (ev.currentTarget as Element).getBoundingClientRect(); emit('seek', (ev.clientX - r.left) / r.width); };
</script>

<style scoped>
.snd-wave { width: 100%; height: 100%; display: block; }
rect { fill: var(--c, var(--accent)); opacity: .45; }
rect.played { opacity: .95; }
.head { stroke: var(--text); stroke-width: .4; vector-effect: non-scaling-stroke; }
</style>
