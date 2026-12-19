<template>
	<div>
		<McWorld2D ref="view" class="am-map" :world="world" :map-dir="mapDir" :chunks="chunks" :fit="fit" :margin="40">
			<template #default="{ px, view: v }">
				<rect :x="v.x" :y="v.z" :width="v.w" :height="v.h" fill="transparent" style="cursor: crosshair" v-on="ev" @pointerdown.prevent="down($event)" />
				<g v-for="z in drawn" :key="z.id" :class="{ sel: z.id === selZone }" :style="{ '--c': areaColor(areaOf(z.id)) }">
					<template v-for="(b, i) in z.boxes" :key="i">
						<rect v-bind="rect(b)" :rx="2 * px" class="am-box" :class="{ plain: areaOf(z.id) === undefined }" />
						<circle v-if="z.id === selZone" :cx="norm(b).x1 + 1" :cy="norm(b).z1 + 1" :r="6 * px" :stroke-width="1.5 * px" fill="var(--bg-panel)" stroke="var(--c)" style="cursor: nwse-resize" v-on="ev" @pointerdown.stop.prevent="down($event, z, i)" />
					</template>
					<text v-bind="rect(z.boxes[0])" :dx="4 * px" :dy="13 * px" :font-size="11 * px" :stroke-width="3 * px" fill="var(--text)" stroke="var(--bg-sunken)" style="font-weight: 600; font-family: var(--font-ui); paint-order: stroke; pointer-events: none">{{ z.name }}{{ areaOf(z.id) ? ` · #${areaOf(z.id)}` : '' }}</text>
				</g>
				<rect v-if="preview" v-bind="rect(preview)" :rx="2 * px" class="am-box" style="--c: var(--accent); opacity: 1" />
			</template>
			<template #empty><McEmpty icon="select_all" :title="$t('builtin.sound.music.map.emptyTitle')">{{ $t('builtin.sound.music.map.emptyHint') }}</McEmpty></template>
		</McWorld2D>
		<p class="ed-hint row gap-2">{{ $t('builtin.sound.music.map.hint') }} <McButton v-if="zone !== undefined && !areaOf(zone)" variant="primary" icon="add" :label="$t('builtin.sound.music.map.createArea')" @click="area = addArea(data!, zone, music)" /></p>
	</div>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McEmpty, McWorld2D } from '@/app/ui';
import { tauriWorld } from '@/app/ui/world/tauri';
import { block, chunksOf, corners, newBox, norm, pick, rect, resize, shift, type Box, type Zone } from '../../zone/geometry';
import { addArea, addZoneArea, areaColor, areaOn } from '../lib/areas';
import { data, mapDir } from '../lib/state';
// `area` is the selected area; a click on a zone without one selects only the zone, and the map offers to create its area.
const area = defineModel<number>('area');
const zone = defineModel<number>('zone');
const props = defineProps<{ music?: number }>();
const { t } = useI18n();
const world = tauriWorld();
const view = ref<InstanceType<typeof McWorld2D>>();
const zones = computed(() => data.value?.zones ?? []);
const areas = computed(() => data.value?.sounds.areas ?? []);
const selZone = computed(() => areas.value.find((a) => a.id === area.value)?.zone ?? zone.value);
const areaOf = (id: number) => areaOn(areas.value, id, area.value);
const drawn = computed(() => [...zones.value].sort((a, b) => Number(a.id === selZone.value) - Number(b.id === selZone.value)));
// Framing only moves when the map loads or a zone is created: dragging must not rescale the view under the pointer.
const fit = shallowRef<number[][]>([]);
const chunks = shallowRef<number[][]>([]);
function refit() {
	fit.value = zones.value.flatMap((z) => z.boxes).flatMap(corners).map((p) => [p[0], p[2]]);
	chunks.value = chunksOf(zones.value);
}
watch(data, refit, { immediate: true });
// Drag on a zone moves it, on a handle resizes box `i`, on empty ground draws a zone + area. Pointer capture sends the gesture to the pressed element, so `ev` sits on the background and handles.
let drag: { i?: number; from: number[]; boxes: Box[]; zone?: Zone } | undefined;
const preview = ref<Box>();
const at = (e: PointerEvent) => view.value!.toWorld(e.clientX, e.clientY).map((v) => block(v));
const ev = { pointermove: move, pointerup: end, pointercancel: end };
function down(e: PointerEvent, handled?: Zone, i?: number) {
	(e.target as Element).setPointerCapture(e.pointerId);
	const p = at(e);
	const z = handled ?? pick(zones.value, p[0], p[1], selZone.value);
	if (!handled) [zone.value, area.value] = [z?.id, areaOn(areas.value, z?.id, area.value)];
	drag = { i, from: p, boxes: z?.boxes.slice() ?? [], zone: z };
}
function move(e: PointerEvent) {
	const p = at(e);
	const { i, from, boxes, zone: z } = drag!;
	if (p[0] === from[0] && p[1] === from[1] && !preview.value) return;
	if (!z) preview.value = { ...newBox(from[0], 64, from[1]), x2: p[0], z2: p[1] };
	else if (i === undefined) z.boxes = shift(boxes, p[0] - from[0], p[1] - from[1]);
	else z.boxes[i] = resize(boxes[i], p[0], p[1]);
}
function end() {
	const r = preview.value && data.value && addZoneArea(data.value, preview.value, (id) => t('builtin.sound.music.map.zoneName', { n: id }), props.music);
	if (r) { [zone.value, area.value] = [r.zone, r.area]; refit(); }
	else if (drag?.zone) chunks.value = chunksOf(zones.value);
	[preview.value, drag] = [undefined, undefined];
}
onBeforeUnmount(() => world.dispose());
</script>
<style scoped>
.am-map { position: relative; height: 380px; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
.am-box { fill: color-mix(in srgb, var(--c) 16%, transparent); stroke: var(--c); stroke-width: 1.5px; vector-effect: non-scaling-stroke; pointer-events: none; opacity: .7; }
.am-box.plain { stroke-dasharray: 4 3; opacity: .5; }
.sel .am-box { fill: color-mix(in srgb, var(--c) 32%, transparent); stroke-width: 2.5px; opacity: 1; }
</style>
