<template>
	<div class="am-root">
		<McWorld2D ref="view" :world="world" :map-dir="mapDir" :chunks="chunks" :fit="fit" :margin="40">
			<template #default="{ px, view: v }">
				<rect :x="v.x" :y="v.z" :width="v.w" :height="v.h" class="am-bg" @pointerdown.prevent="down($event)" />
				<g v-for="z in drawn" :key="z.id" :class="{ sel: z.id === selZone }" :style="{ '--c': colorOf(z.id) }">
					<rect v-for="(b, i) in z.boxes" :key="i" v-bind="rect(b)" :rx="2 * px" class="am-box" :class="{ plain: !areaOf(z.id) }" />
					<text :x="rect(z.boxes[0]).x + 4 * px" :y="rect(z.boxes[0]).y + 13 * px" :font-size="11 * px" :stroke-width="3 * px" class="am-label">{{ z.name }}{{ areaOf(z.id) ? ` · #${areaOf(z.id)}` : '' }}</text>
				</g>
				<rect v-if="preview" v-bind="rect(preview)" :rx="2 * px" class="am-box am-new" />
				<template v-if="selected">
					<rect
						v-for="(b, i) in selected.boxes" :key="`h${i}`" class="am-handle" :style="{ '--c': colorOf(selected.id) }"
						:x="rect(b).x + rect(b).width - 5 * px" :y="rect(b).y + rect(b).height - 5 * px" :width="10 * px" :height="10 * px" :rx="2 * px" :stroke-width="1.5 * px"
						@pointerdown.stop.prevent="down($event, i)"
					/>
				</template>
			</template>
			<template #empty><McEmpty icon="select_all" :title="$t('builtin.sound.music.map.emptyTitle')">{{ $t('builtin.sound.music.map.emptyHint') }}</McEmpty></template>
		</McWorld2D>
		<div class="am-hint"><span>{{ $t('builtin.sound.music.map.hint') }}</span></div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McEmpty, McWorld2D } from '@/app/ui';
import { tauriWorld } from '@/app/ui/world/tauri';
import { block, chunksOf, corners, newBox, norm, pick, rect, resize, shift, size, type Box, type Zone } from '../../zone/geometry';
import { addArea, addZoneArea, areaColor, hitAt } from '../lib/areas';
import { data, mapDir } from '../lib/state';

// `area` is the selected area; a click on a zone without an area selects only the zone (`zone`), where the parent offers to create one.
const area = defineModel<number>('area');
const zone = defineModel<number>('zone');
const props = defineProps<{ music?: number }>();
const { t } = useI18n();
const world = tauriWorld();

const zones = computed(() => data.value?.zones ?? []);
const areas = computed(() => data.value?.sounds.areas ?? []);
const selZone = computed(() => areas.value.find((a) => a.id === area.value)?.zone ?? zone.value);
const selected = computed(() => zones.value.find((z) => z.id === selZone.value));
const areaOf = (id: number) => (areas.value.find((a) => a.id === area.value && a.zone === id) ?? areas.value.find((a) => a.zone === id))?.id;
const colorOf = (id: number) => (areaOf(id) === undefined ? 'var(--text-faint)' : areaColor(areaOf(id)!));
const footprint = (z: Zone) => z.boxes.reduce((s, b) => s + size(b)[0] * size(b)[2], 0);
// Zones with an area on top, the selected one last, biggest first so a small zone stays visible.
const drawn = computed(() => [...zones.value].sort((a, b) => Number(a.id === selZone.value) - Number(b.id === selZone.value) || Number(areaOf(a.id) !== undefined) - Number(areaOf(b.id) !== undefined) || footprint(b) - footprint(a)));

const view = ref<InstanceType<typeof McWorld2D>>();
// Framing only moves when the map is loaded or a zone is created: dragging must not rescale the view under the pointer.
const fit = shallowRef<number[][]>([]);
const chunks = shallowRef<number[][]>([]);

function refit() {
	fit.value = zones.value.flatMap((z) => z.boxes).flatMap(corners).map((p) => [p[0], p[2]]);
	chunks.value = chunksOf(zones.value);
}
watch(data, refit);
onBeforeMount(refit);

function select(hit: { zone?: number; area?: number }) {
	zone.value = hit.zone;
	area.value = hit.area;
}

// Drag on a zone moves its boxes, on a corner square resizes that box, on empty ground draws a new zone with its area.
type Drag = { index?: number; from: number[]; boxes: Box[]; moved: boolean; draw?: boolean; zone?: Zone };
let drag: Drag | undefined;
const preview = ref<Box>();
const EVENTS = [['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const;

function at(e: PointerEvent) {
	const [x, z] = view.value!.toWorld(e.clientX, e.clientY);
	return [block(x), block(z)];
}

function down(e: PointerEvent, index?: number) {
	const p = at(e);
	if (index === undefined) select(hitAt(data.value!, p[0], p[1], area.value));
	const z = zones.value.find((x) => x.id === selZone.value);
	drag = { index, from: p, boxes: z?.boxes.map((b) => ({ ...b })) ?? [], moved: false, draw: !z, zone: z };
	for (const [name, fn] of EVENTS) window.addEventListener(name, fn);
}

function move(e: PointerEvent) {
	if (!drag) return;
	const p = at(e);
	const dx = p[0] - drag.from[0];
	const dz = p[1] - drag.from[1];
	if (!dx && !dz && !drag.moved) return;
	drag.moved = true;
	if (drag.draw) {
		preview.value = { ...newBox(drag.from[0], 64, drag.from[1]), x2: p[0], z2: p[1] };
	} else if (drag.index === undefined) {
		drag.zone!.boxes = shift(drag.boxes, dx, dz);
	} else {
		const n = norm(drag.boxes[drag.index]);
		drag.zone!.boxes[drag.index] = resize(drag.boxes[drag.index], n.x1 + dx, n.z1 + dz);
	}
}

function up() {
	for (const [name, fn] of EVENTS) window.removeEventListener(name, fn);
	const box = preview.value;
	preview.value = undefined;
	if (drag?.draw && box && data.value) {
		const r = addZoneArea(data.value, box, (id) => t('builtin.sound.music.map.zoneName', { n: id }), props.music);
		select({ zone: r.zone, area: r.area });
		refit();
	} else if (drag?.moved) {
		chunks.value = chunksOf(zones.value);
	}
	drag = undefined;
}

// Offered by the parent for a zone that has no area yet.
function createArea() {
	if (zone.value === undefined || !data.value) return;
	area.value = addArea(data.value, zone.value, props.music);
}
defineExpose({ createArea });

onBeforeUnmount(() => {
	up();
	world.dispose();
});
</script>

<style scoped>
.am-root { position: relative; height: 380px; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
.am-hint { position: absolute; left: 8px; bottom: 32px; pointer-events: none; font-size: var(--fs-cap); color: var(--text-muted); background: var(--bg-panel); border: 1px solid var(--border); border-radius: var(--r-chip); padding: 2px 6px; }
.am-bg { fill: transparent; cursor: crosshair; }
.am-box { fill: color-mix(in srgb, var(--c) 16%, transparent); stroke: var(--c); stroke-width: 1.5px; vector-effect: non-scaling-stroke; pointer-events: none; opacity: .7; }
.am-box.plain { fill: color-mix(in srgb, var(--text-faint) 6%, transparent); stroke-dasharray: 4 3; opacity: .5; }
.sel .am-box { fill: color-mix(in srgb, var(--c) 32%, transparent); stroke-width: 2.5px; opacity: 1; }
.am-new { --c: var(--accent); fill: color-mix(in srgb, var(--accent) 20%, transparent); stroke: var(--accent); opacity: 1; }
.am-label { font-family: var(--font-ui); font-weight: 600; fill: var(--text); paint-order: stroke; stroke: var(--bg-sunken); pointer-events: none; }
.am-handle { fill: var(--bg-panel); stroke: var(--c); cursor: nwse-resize; }
</style>
