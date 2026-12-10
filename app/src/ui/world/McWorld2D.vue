<template>
	<div ref="root" class="mc-world2d">
		<svg v-if="view" :viewBox="`${view.x} ${view.z} ${view.w} ${view.h}`" role="img" :aria-label="$t('components.world.topView')">
			<template v-if="showRelief">
				<image
					v-for="[rr, tile] in tiles" :key="rr" :href="tile.url"
					:x="tile.bounds.x0" :y="tile.bounds.z0" :width="tile.bounds.x1 - tile.bounds.x0 + 1" :height="tile.bounds.z1 - tile.bounds.z0 + 1"
					preserveAspectRatio="none" class="relief"
				/>
			</template>
			<g class="grid" :class="{ dark: showRelief && tiles.size }"><line v-for="gx in grid.xs" :key="`x${gx}`" :x1="gx" :y1="view.z" :x2="gx" :y2="view.z + view.h" /><line v-for="gz in grid.zs" :key="`z${gz}`" :x1="view.x" :y1="gz" :x2="view.x + view.w" :y2="gz" /></g>
			<slot :px="px" :view="view" />
		</svg>
		<slot v-else name="empty" />

		<div class="tools">
			<slot name="tools" />
			<McTooltip v-if="showRelief" :text="$t('components.world.refresh')">
				<McButton :size="24" icon="refresh" :loading="loading" :aria-label="$t('components.world.refresh')" @click="refresh" />
			</McTooltip>
			<McButton :size="24" icon="landscape" :variant="showRelief ? 'primary' : 'secondary'" :label="$t('components.world.relief')" :aria-pressed="showRelief" @click="showRelief = !showRelief" />
		</div>
		<div class="notes">
			<span v-if="showRelief && error" class="note error">{{ $t('components.world.reliefError') }} : {{ error }}</span>
			<span v-if="view" class="note">{{ $t('components.world.legend') }}<template v-if="showRelief"> · {{ $t('components.world.reliefHint') }}</template></span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Bounds } from '@/app/core/world/region';
import McButton from '../form/McButton.vue';
import McTooltip from '../McTooltip.vue';
import type { WorldClient } from './client';

// Slots: default (SVG content in world units, with px = world units per CSS pixel), tools (extra buttons), empty (when nothing is framed).
const props = withDefaults(defineProps<{ world: WorldClient, mapDir: string, chunks: number[][], fit: number[][], margin?: number }>(), { margin: 16 });

// Size of the element, to keep marks and text at a fixed pixel size whatever the zoom
const root = ref<HTMLElement>();
const size = ref({ w: 600, h: 300 });
let observer: ResizeObserver | undefined;
onMounted(() => {
	observer = new ResizeObserver(([entry]) => { size.value = { w: entry.contentRect.width || 600, h: entry.contentRect.height || 300 }; });
	if (root.value) observer.observe(root.value);
});
onBeforeUnmount(() => observer?.disconnect());

// North up: screen x = world x, screen y = world z. Fits every point with the margin around, keeping the element ratio.
const view = computed(() => {
	if (!props.fit.length) return undefined;
	const xs = props.fit.map((p) => p[0]), zs = props.fit.map((p) => p[1]), m = props.margin;
	const x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, z0 = Math.min(...zs) - m, z1 = Math.max(...zs) + m;
	const s = Math.min(size.value.w / (x1 - x0), size.value.h / (z1 - z0));
	const w = size.value.w / s, h = size.value.h / s;
	return { x: (x0 + x1) / 2 - w / 2, z: (z0 + z1) / 2 - h / 2, w, h, s };
});
const px = computed(() => 1 / (view.value?.s ?? 1));
const grid = computed(() => {
	const v = view.value;
	if (!v) return { xs: [], zs: [] };
	const steps = (from: number, len: number) => { const out: number[] = []; for (let g = Math.ceil(from / 16) * 16; g < from + len; g += 16) out.push(g); return out; };
	return { xs: steps(v.x, v.w), zs: steps(v.z, v.h) };
});
/** World x, z under a screen point. */
function toWorld(clientX: number, clientY: number): [number, number] {
	const r = root.value!.getBoundingClientRect(), v = view.value!;
	return [v.x + (clientX - r.left) / r.width * v.w, v.z + (clientY - r.top) / r.height * v.h];
}
defineExpose({ toWorld });

// Relief, read from the world's region files (on by default: it makes the view readable).
const showRelief = ref(true), loading = ref(false), error = ref('');
// One relief image per region the chunks cross: each shows up as soon as it is ready, replacing its old version in place.
const tiles = ref(new Map<string, { url: string; bounds: Bounds }>());
function setTile(rr: string, tile?: { url: string; bounds: Bounds }) {
	const old = tiles.value.get(rr);
	if (old) URL.revokeObjectURL(old.url);
	if (tile) tiles.value.set(rr, tile); else tiles.value.delete(rr);
}
let timer: ReturnType<typeof setTimeout> | undefined, generation = 0;
async function loadRelief() {
	const id = ++generation, byRegion = new Map<string, number[][]>();
	for (const c of props.chunks) { const rr = `${c[0] >> 5},${c[1] >> 5}`; byRegion.set(rr, [...byRegion.get(rr) ?? [], c]); }
	for (const rr of [...tiles.value.keys()]) if (!byRegion.has(rr)) setTile(rr);
	if (!byRegion.size) { loading.value = false; return; }
	loading.value = true; error.value = '';
	try {
		performance.mark('relief-load');
		for (const [rr, list] of byRegion) {
			const { bounds, blob } = await props.world.relief(props.mapDir, list);
			if (id !== generation) return;
			setTile(rr, { url: URL.createObjectURL(blob), bounds });
		}
		performance.measure('relief', 'relief-load');
	} catch (e) {
		if (id === generation) error.value = e instanceof Error ? e.message : String(e);
	} finally {
		if (id === generation) loading.value = false;
	}
}
// The worker re-reads every region whose mtime changed.
function refresh() { clearTimeout(timer); void loadRelief(); }
watch(() => [showRelief.value, JSON.stringify(props.chunks)] as const, () => {
	clearTimeout(timer); generation++;
	if (!showRelief.value) { for (const rr of [...tiles.value.keys()]) setTile(rr); loading.value = false; return; }
	timer = setTimeout(() => void loadRelief(), 250);
}, { immediate: true });
// The world client belongs to the caller, who disposes it.
onBeforeUnmount(() => { clearTimeout(timer); generation++; for (const rr of [...tiles.value.keys()]) setTile(rr); });
</script>

<style scoped>
.mc-world2d{position:relative;height:100%;overflow:hidden;background:var(--bg-sunken)}
.mc-world2d svg{display:block;width:100%;height:100%}
.relief{image-rendering:pixelated;opacity:.92}
.grid line{stroke:var(--border-strong);stroke-width:1px;vector-effect:non-scaling-stroke;opacity:.7}
.grid.dark line{stroke:#000;opacity:.22}
.tools{position:absolute;top:8px;right:8px;display:flex;gap:4px}
.notes{position:absolute;left:8px;bottom:8px;right:8px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none}
.note{font-size:var(--fs-cap);color:var(--text-muted);background:var(--bg-panel);border:1px solid var(--border);border-radius:var(--r-chip);padding:2px 6px;max-width:100%}
.note.error{color:var(--danger)}
</style>
