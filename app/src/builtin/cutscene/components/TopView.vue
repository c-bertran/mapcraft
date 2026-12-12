<template>
	<WorldView
		v-if="worldOpened" v-show="worldView" :cutscene="cutscene" :rigs="rigs" :time="time" :selection="selection" :world="world" :map-dir="mapDir"
		@select="$emit('select', $event)" @add-key="$emit('addKey', $event)" @top="worldView = false"
	/>
	<McWorld2D v-show="!worldView" :world="world" :map-dir="mapDir" :chunks="chunks" :fit="fit">
		<template #default="{ px }">
			<polyline v-for="(shot, i) in paths" :key="`s${i}`" :points="shot" class="path" :stroke-width="2.5 * px" />
			<g v-for="(actor, a) in cutscene.actors" :key="`a${actor.id}`" :style="{ '--c': actorColor(a) }">
				<polyline :points="actorPoints(actor)" class="apath" :stroke-width="2 * px" :stroke-dasharray="`${4 * px} ${3 * px}`" />
				<circle
					v-for="(key, j) in actor.keys" :key="j" :cx="key.x" :cy="key.z" :r="(isKey(key) ? 6 : 4) * px"
					class="akey" :stroke-width="1.5 * px" @click="$emit('select', { kind: 'key', key, actor })"
				/>
				<g v-if="actorPose(actor, time)" class="actor" @click="$emit('select', { kind: 'actor', actor })">
					<rect :x="actorPose(actor, time)![0] - 5 * px" :y="actorPose(actor, time)![2] - 5 * px" :width="10 * px" :height="10 * px" :stroke-width="1.5 * px" />
					<text :x="actorPose(actor, time)![0] + 8 * px" :y="actorPose(actor, time)![2] + 4 * px" :font-size="11 * px" :stroke-width="3 * px">{{ actor.name }}</text>
				</g>
			</g>
			<g v-for="(key, i) in cameraKeys" :key="`c${i}`" class="ckey" :class="{ sel: isKey(key) }" @click="$emit('select', { kind: 'key', key })">
				<rect
					:x="key.x - 5 * px" :y="key.z - 5 * px" :width="10 * px" :height="10 * px" :transform="`rotate(45 ${key.x} ${key.z})`"
					:stroke-width="(isKey(key) ? 3 : 1.5) * px"
				/>
				<text :x="key.x + 8 * px" :y="key.z - 6 * px" :font-size="11 * px" :stroke-width="3 * px">{{ i + 1 }}{{ key.cut ? ' ✂' : '' }} · {{ fmt(key.t) }} s · y {{ fmt(key.y) }}</text>
			</g>
			<g v-if="pose" class="cam">
				<line :x1="pose[0]" :y1="pose[2]" :x2="pose[0] + dir[0] * 60 * px" :y2="pose[2] + dir[1] * 60 * px" :stroke-width="px" :stroke-dasharray="`${3 * px} ${3 * px}`" />
				<polygon :points="triangle(px)" />
			</g>
		</template>
		<template #empty><McEmpty icon="map" :title="$t('components.world.topView')">{{ s('noKeys') }}</McEmpty></template>
		<template #tools><McButton :size="24" icon="view_in_ar" :label="$t('components.world.view3d')" @click="worldView = worldOpened = true" /></template>
	</McWorld2D>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { McButton, McEmpty, McWorld2D } from '@/app/ui';
import { tauriWorld } from '@/app/ui/world/tauri';
import { currentMapDir } from '@/app/useMapEditor';
import { useSeq, type Actor, type Cutscene, type Key, type Position, type Rig, type Selection } from '../interface';
import { actorPath, actorPose, framesOf, shotsOf } from '../paths';
import { corridor } from '../relief';
import { actorColor, fmt } from '../timeline';
import WorldView from './WorldView.vue';

const props = defineProps<{ cutscene: Cutscene, rigs: Rig[], time: number, selection: Selection }>();
defineEmits<{ select: [selection: Selection]; addKey: [position: Position] }>();
const s = useSeq();
const worldView = ref(false);
const worldOpened = ref(false);
const world = tauriWorld();
const mapDir = currentMapDir();
onBeforeUnmount(() => world.dispose());

const cameraKeys = computed(() => [...props.cutscene.camera.keys].sort((a, b) => a.t - b.t));
const fit = computed(() => [...props.cutscene.camera.keys, ...props.cutscene.actors.flatMap((a) => a.keys)].map((k) => [k.x, k.z]));
const chunks = computed(() => corridor(props.cutscene));
const allFrames = computed(() => framesOf(props.cutscene));
const paths = computed(() => shotsOf(props.cutscene, (p) => `${p[0]},${p[2]}`).filter((shot) => shot.length > 1).map((shot) => shot.join(' ')));
const pose = computed(() => allFrames.value[Math.min(allFrames.value.length - 1, Math.max(0, Math.round(props.time * 20)))]);
const dir = computed(() => {
	const yaw = (pose.value?.[3] ?? 0) * Math.PI / 180;
	return [-Math.sin(yaw), Math.cos(yaw)];
});

const actorPoints = (actor: Actor) => actorPath(actor).map((p) => `${p[0]},${p[2]}`).join(' ');
const isKey = (key: Key) => props.selection.kind === 'key' && props.selection.key === key;

function triangle(px: number) {
	if (!pose.value) return '';
	const [x, , z] = pose.value;
	const [dx, dz] = dir.value;
	const l = 14 * px;
	const w = 7 * px;
	return `${x + dx * l},${z + dz * l} ${x - dz * w},${z + dx * w} ${x + dz * w},${z - dx * w}`;
}
</script>

<style scoped>
.path {
	fill: none;
	stroke: var(--kind-cut);
	stroke-linejoin: round;
	stroke-linecap: round;
}
.apath {
	fill: none;
	stroke: var(--c);
	opacity: .85;
}
.akey {
	fill: var(--c);
	stroke: var(--bg-panel);
	cursor: pointer;
}
.actor, .ckey { cursor: pointer; }
.actor rect {
	fill: var(--c);
	stroke: var(--text);
}
.ckey rect {
	fill: var(--kind-cut);
	stroke: var(--bg-panel);
}
.ckey.sel rect { stroke: var(--focus); }
text {
	fill: var(--text);
	paint-order: stroke;
	stroke: var(--bg-panel);
	stroke-linejoin: round;
	font-family: var(--font-ui);
	pointer-events: none;
}
.cam line { stroke: var(--danger); }
.cam polygon { fill: var(--danger); }
</style>
