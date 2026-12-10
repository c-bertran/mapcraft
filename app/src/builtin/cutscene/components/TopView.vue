<template>
	<!-- Once opened, the 3D view stays mounted so its GL context and uploads survive switching back and forth. -->
	<WorldView v-if="worldOpened" v-show="worldView" :cutscene="cutscene" :rigs="rigs" :time="time" :selection="selection" :world="world" :map-dir="mapDir" @select="$emit('select', $event)" @add-key="$emit('addKey', $event)" @top="worldView = false" />
	<McWorld2D v-show="!worldView" :world="world" :map-dir="mapDir" :chunks="chunks" :fit="fit">
		<template #default="{ px }">
			<!-- camera path, broken at cuts -->
			<polyline v-for="(shot, i) in paths" :key="`s${i}`" :points="shot" class="path" :stroke-width="2.5 * px" />
			<!-- actors -->
			<g v-for="(actor, a) in cutscene.actors" :key="`a${actor.id}`" :style="{ '--c': actorColor(a) }">
				<polyline :points="actorPath(actor)" class="apath" :stroke-width="2 * px" :stroke-dasharray="`${4 * px} ${3 * px}`" />
				<circle
					v-for="(key, j) in actor.keys" :key="j" :cx="key.x" :cy="key.z" :r="(isKey(key) ? 6 : 4) * px"
					class="akey" :stroke-width="1.5 * px" @click="$emit('select', { kind: 'key', key, actor })"
				/>
				<g v-if="actorPose(actor)" class="actor" @click="$emit('select', { kind: 'actor', actor })">
					<rect :x="actorPose(actor)![0] - 5 * px" :y="actorPose(actor)![2] - 5 * px" :width="10 * px" :height="10 * px" :stroke-width="1.5 * px" />
					<text :x="actorPose(actor)![0] + 8 * px" :y="actorPose(actor)![2] + 4 * px" :font-size="11 * px" :stroke-width="3 * px">{{ actor.name }}</text>
				</g>
			</g>
			<!-- camera keys -->
			<g v-for="(key, i) in cameraKeys" :key="`c${i}`" class="ckey" :class="{ sel: isKey(key) }" @click="$emit('select', { kind: 'key', key })">
				<rect
					:x="key.x - 5 * px" :y="key.z - 5 * px" :width="10 * px" :height="10 * px" :transform="`rotate(45 ${key.x} ${key.z})`"
					:stroke-width="(isKey(key) ? 3 : 1.5) * px"
				/>
				<text :x="key.x + 8 * px" :y="key.z - 6 * px" :font-size="11 * px" :stroke-width="3 * px">{{ i + 1 }}{{ key.cut ? ' ✂' : '' }} · {{ fmt(key.t) }} s · y {{ fmt(key.y) }}</text>
			</g>
			<!-- camera at the playhead -->
			<g v-if="pose" class="cam">
				<line :x1="pose[0]" :y1="pose[2]" :x2="pose[0] + dir[0] * 60 * px" :y2="pose[2] + dir[1] * 60 * px" :stroke-width="px" :stroke-dasharray="`${3 * px} ${3 * px}`" />
				<polygon :points="triangle(px)" />
			</g>
		</template>
		<template #empty><McEmpty icon="map" :title="$t('components.world.topView')">{{ $t('builtin.cutscene.seq.noKeys') }}</McEmpty></template>
		<template #tools><McButton :size="24" icon="view_in_ar" :label="$t('components.world.view3d')" @click="worldView = worldOpened = true" /></template>
	</McWorld2D>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { McButton, McEmpty, McWorld2D } from '@/app/ui';
import { tauriWorld } from '@/app/ui/world/tauri';
import { frames, prepare, sample } from '@/app/core/gen/cutscene';
import { mapStore } from '@/store/map';
import type { Actor, Cutscene, Key, Rig, Selection } from '../interface';
import { corridor } from '../relief';
import { actorColor } from '../timeline';
import WorldView from './WorldView.vue';
const worldView = ref(false), worldOpened = ref(false);

const props = defineProps<{ cutscene: Cutscene, rigs: Rig[], time: number, selection: Selection }>();
defineEmits<{ select: [selection: Selection]; addKey: [position: { point: number[]; rotation: number[] }] }>();
const fmt = (t: number) => String(Number(t.toFixed(2)));

const keys = computed(() => [...props.cutscene.camera.keys, ...props.cutscene.actors.flatMap((a) => a.keys)]);
const fit = computed(() => keys.value.map((k) => [k.x, k.z]));
const cameraKeys = computed(() => [...props.cutscene.camera.keys].sort((a, b) => a.t - b.t));
const allFrames = computed(() => props.cutscene.camera.keys.length ? frames(props.cutscene) : []);
const paths = computed(() => {
	const cuts = new Set(props.cutscene.camera.keys.filter((k) => k.cut).map((k) => Math.round(k.t * 20)));
	const shots: string[][] = [[]];
	allFrames.value.forEach((p, i) => { if (cuts.has(i) && i) shots.push([]); shots.at(-1)!.push(`${p[0]},${p[2]}`); });
	return shots.filter((s) => s.length > 1).map((s) => s.join(' '));
});
const pose = computed(() => allFrames.value[Math.min(allFrames.value.length - 1, Math.max(0, Math.round(props.time * 20)))]);
const dir = computed(() => { const a = (pose.value?.[3] ?? 0) * Math.PI / 180; return [-Math.sin(a), Math.cos(a)]; });
const triangle = (px: number) => {
	if (!pose.value) return '';
	const [x, , z] = pose.value, [dx, dz] = dir.value, l = 14 * px, w = 7 * px;
	return `${x + dx * l},${z + dz * l} ${x - dz * w},${z + dx * w} ${x + dz * w},${z - dx * w}`;
};

function actorPath(actor: Actor) {
	if (actor.keys.length < 2) return '';
	const ks = prepare(actor.keys), out: string[] = [];
	for (let i = Math.round(ks[0].t * 20); i <= Math.round(ks.at(-1)!.t * 20); i++) { const p = sample(ks, i / 20, false); out.push(`${p[0]},${p[2]}`); }
	return out.join(' ');
}
function actorPose(actor: Actor) {
	if (!actor.keys.length) return undefined;
	const to = typeof actor.to === 'number' ? actor.to : Infinity;
	if (props.time < (actor.from ?? 0) || props.time > to) return undefined;
	return sample(prepare(actor.keys), props.time, false);
}
const isKey = (key: Key) => props.selection.kind === 'key' && props.selection.key === key;

// The world worker lives as long as this panel, so the 3D view reuses its parsed regions and meshes.
const world = tauriWorld();
const mapDir = mapStore().getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');
const chunks = computed(() => corridor(props.cutscene));
onBeforeUnmount(() => world.dispose());
</script>

<style scoped>
.path{fill:none;stroke:var(--kind-cut);stroke-linejoin:round;stroke-linecap:round}
.apath{fill:none;stroke:var(--c);opacity:.85}
.akey{fill:var(--c);stroke:var(--bg-panel);cursor:pointer}
.actor{cursor:pointer}.actor rect{fill:var(--c);stroke:var(--text)}
.ckey{cursor:pointer}.ckey rect{fill:var(--kind-cut);stroke:var(--bg-panel)}.ckey.sel rect{stroke:var(--focus)}
text{fill:var(--text);paint-order:stroke;stroke:var(--bg-panel);stroke-linejoin:round;font-family:var(--font-ui);pointer-events:none}
.cam line{stroke:var(--danger)}.cam polygon{fill:var(--danger)}
</style>
