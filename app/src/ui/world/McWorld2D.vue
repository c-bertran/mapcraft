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
			<g class="grid" :class="{ dark: showRelief && tiles.size }">
				<line v-for="gx in grid.xs" :key="`x${gx}`" :x1="gx" :y1="view.z" :x2="gx" :y2="view.z + view.h" />
				<line v-for="gz in grid.zs" :key="`z${gz}`" :x1="view.x" :y1="gz" :x2="view.x + view.w" :y2="gz" />
			</g>
			<slot :px="px" :view="view" />
		</svg>
		<slot v-else name="empty" />

		<div class="tools">
			<slot name="tools" />
			<McTooltip v-if="showRelief" :text="$t('components.world.refresh')">
				<McButton :size="24" icon="refresh" :loading="loading" :aria-label="$t('components.world.refresh')" @click="refresh" />
			</McTooltip>
			<McButton
				:size="24"
				icon="landscape"
				:variant="showRelief ? 'primary' : 'secondary'"
				:label="$t('components.world.relief')"
				:aria-pressed="showRelief"
				@click="showRelief = !showRelief"
			/>
		</div>
		<div class="notes">
			<span v-if="showRelief && error" class="note error">{{ $t('components.world.reliefError') }} : {{ error }}</span>
			<span v-if="view" class="note">
				{{ $t('components.world.legend') }}
				<template v-if="showRelief"> · {{ $t('components.world.reliefHint') }}</template>
			</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Bounds } from '@/app/core/world/region';
import McButton from '../form/McButton.vue';
import McTooltip from '../McTooltip.vue';
import type { WorldClient } from './client';
import './world.css';

const props = withDefaults(defineProps<{ world: WorldClient; mapDir: string; chunks: number[][]; fit: number[][]; margin?: number }>(), { margin: 16 });

const root = ref<HTMLElement>();
const size = ref({ w: 600, h: 300 });
let observer: ResizeObserver | undefined;
onMounted(() => {
	observer = new ResizeObserver(([entry]) => {
		size.value = { w: entry.contentRect.width || 600, h: entry.contentRect.height || 300 };
	});
	observer.observe(root.value!);
});
onBeforeUnmount(() => observer?.disconnect());

const view = computed(() => {
	if (!props.fit.length) {
		return undefined;
	}
	const xs = props.fit.map((p) => p[0]);
	const zs = props.fit.map((p) => p[1]);
	const m = props.margin;
	const x0 = Math.min(...xs) - m;
	const x1 = Math.max(...xs) + m;
	const z0 = Math.min(...zs) - m;
	const z1 = Math.max(...zs) + m;
	const s = Math.min(size.value.w / (x1 - x0), size.value.h / (z1 - z0));
	const w = size.value.w / s;
	const h = size.value.h / s;
	return { x: (x0 + x1) / 2 - w / 2, z: (z0 + z1) / 2 - h / 2, w, h, s };
});
const px = computed(() => 1 / (view.value?.s ?? 1));
const grid = computed(() => {
	const v = view.value;
	if (!v) {
		return { xs: [], zs: [] };
	}
	const steps = (from: number, len: number) => {
		const out: number[] = [];
		for (let g = Math.ceil(from / 16) * 16; g < from + len; g += 16) {
			out.push(g);
		}
		return out;
	};
	return { xs: steps(v.x, v.w), zs: steps(v.z, v.h) };
});
function toWorld(clientX: number, clientY: number): [number, number] {
	const r = root.value!.getBoundingClientRect();
	const v = view.value!;
	return [v.x + ((clientX - r.left) / r.width) * v.w, v.z + ((clientY - r.top) / r.height) * v.h];
}
defineExpose({ toWorld });

const showRelief = ref(true);
const loading = ref(false);
const error = ref('');
const tiles = ref(new Map<string, { url: string; bounds: Bounds }>());
function setTile(rr: string, tile?: { url: string; bounds: Bounds }) {
	const old = tiles.value.get(rr);
	if (old) {
		URL.revokeObjectURL(old.url);
	}
	if (tile) {
		tiles.value.set(rr, tile);
	} else {
		tiles.value.delete(rr);
	}
}
const clearTiles = () => {
	for (const rr of [...tiles.value.keys()]) {
		setTile(rr);
	}
};
let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
async function loadRelief() {
	const id = ++generation;
	const byRegion = new Map<string, number[][]>();
	for (const c of props.chunks) {
		const rr = `${c[0] >> 5},${c[1] >> 5}`;
		byRegion.set(rr, [...(byRegion.get(rr) ?? []), c]);
	}
	for (const rr of [...tiles.value.keys()]) {
		if (!byRegion.has(rr)) {
			setTile(rr);
		}
	}
	if (!byRegion.size) {
		loading.value = false;
		return;
	}
	loading.value = true;
	error.value = '';
	try {
		performance.mark('relief-load');
		for (const [rr, list] of byRegion) {
			const { bounds, blob } = await props.world.relief(props.mapDir, list);
			if (id !== generation) {
				return;
			}
			setTile(rr, { url: URL.createObjectURL(blob), bounds });
		}
		performance.measure('relief', 'relief-load');
	} catch (e) {
		if (id === generation) {
			error.value = e instanceof Error ? e.message : String(e);
		}
	} finally {
		if (id === generation) {
			loading.value = false;
		}
	}
}
function refresh() {
	clearTimeout(timer);
	void loadRelief();
}
watch(
	() => [showRelief.value, JSON.stringify(props.chunks)] as const,
	() => {
		clearTimeout(timer);
		generation++;
		if (!showRelief.value) {
			clearTiles();
			loading.value = false;
			return;
		}
		timer = setTimeout(() => void loadRelief(), 250);
	},
	{ immediate: true },
);
onBeforeUnmount(() => {
	clearTimeout(timer);
	generation++;
	clearTiles();
});
</script>

<style scoped>
.mc-world2d svg {
	display: block;
	width: 100%;
	height: 100%;
}
.relief {
	image-rendering: pixelated;
	opacity: 0.92;
}
.grid line {
	stroke: var(--border-strong);
	stroke-width: 1px;
	vector-effect: non-scaling-stroke;
	opacity: 0.7;
}
.grid.dark line {
	stroke: #000;
	opacity: 0.22;
}
</style>
