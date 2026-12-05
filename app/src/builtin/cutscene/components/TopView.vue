<template>
	<!-- Once opened, the 3D view stays mounted so its GL context and uploads survive switching back and forth. -->
	<WorldView v-if="worldOpened" v-show="worldView" :cutscene="cutscene" :rigs="rigs" :time="time" :selection="selection" :world="world" :map-dir="mapDir" @select="$emit('select', $event)" @add-key="$emit('addKey', $event)" @top="worldView = false" />
	<div v-show="!worldView" ref="root" class="top">
		<svg v-if="view" :viewBox="`${view.x} ${view.z} ${view.w} ${view.h}`" role="img" :aria-label="$t('builtin.cutscene.seq.topView')">
			<template v-if="showRelief">
				<image
					v-for="[rr, tile] in tiles" :key="rr" :href="tile.url"
					:x="tile.bounds.x0" :y="tile.bounds.z0" :width="tile.bounds.x1 - tile.bounds.x0 + 1" :height="tile.bounds.z1 - tile.bounds.z0 + 1"
					preserveAspectRatio="none" class="relief"
				/>
			</template>
			<g class="grid" :class="{ dark: showRelief && tiles.size }"><line v-for="gx in grid.xs" :key="`x${gx}`" :x1="gx" :y1="view.z" :x2="gx" :y2="view.z + view.h" /><line v-for="gz in grid.zs" :key="`z${gz}`" :x1="view.x" :y1="gz" :x2="view.x + view.w" :y2="gz" /></g>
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
				<polygon :points="triangle" />
			</g>
		</svg>
		<McEmpty v-else icon="map" :title="$t('builtin.cutscene.seq.topView')">{{ $t('builtin.cutscene.seq.noKeys') }}</McEmpty>

		<div class="tools">
			<McButton :size="24" icon="view_in_ar" :label="$t('builtin.cutscene.seq.view3d')" @click="worldView = worldOpened = true" />
			<McTooltip v-if="showRelief" :text="$t('builtin.cutscene.seq.refresh')">
				<McButton :size="24" icon="refresh" :loading="loading" :aria-label="$t('builtin.cutscene.seq.refresh')" @click="refresh" />
			</McTooltip>
			<McButton :size="24" icon="landscape" :variant="showRelief ? 'primary' : 'secondary'" :label="$t('builtin.cutscene.seq.relief')" :aria-pressed="showRelief" @click="showRelief = !showRelief" />
		</div>
		<div class="notes">
			<span v-if="showRelief && error" class="note error">{{ $t('builtin.cutscene.seq.reliefError') }} : {{ error }}</span>
			<span v-if="view" class="note">{{ $t('builtin.cutscene.seq.legend') }}<template v-if="showRelief"> · {{ $t('builtin.cutscene.seq.reliefHint') }}</template></span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { McButton, McEmpty, McTooltip } from '@/app/ui';
import { frames, prepare, sample } from '@/app/core/gen/cutscene';
import type { Bounds } from '@/app/core/world/region';
import { mapStore } from '@/store/map';
import type { Actor, Cutscene, Key, Rig, Selection } from '../interface';
import { corridor, tauriWorld } from '../relief';
import { actorColor } from '../timeline';
import WorldView from './WorldView.vue';
const worldView = ref(false), worldOpened = ref(false);

const props = defineProps<{ cutscene: Cutscene, rigs: Rig[], time: number, selection: Selection }>();
defineEmits<{ select: [selection: Selection]; addKey: [position: { point: number[]; rotation: number[] }] }>();
const fmt = (t: number) => String(Number(t.toFixed(2)));

// Size of the element, to keep marks and text at a fixed pixel size whatever the zoom
const root = ref<HTMLElement>();
const size = ref({ w: 600, h: 300 });
let observer: ResizeObserver | undefined;
onMounted(() => {
	observer = new ResizeObserver(([entry]) => { size.value = { w: entry.contentRect.width || 600, h: entry.contentRect.height || 300 }; });
	if (root.value) observer.observe(root.value);
});
watch(root, (el, old) => { if (old) observer?.unobserve(old); if (el) observer?.observe(el); });
onBeforeUnmount(() => observer?.disconnect());

const keys = computed(() => [...props.cutscene.camera.keys, ...props.cutscene.actors.flatMap((a) => a.keys)]);
// North up: screen x = world x, screen y = world z. Fits every key with 16 blocks around, keeping the element ratio.
const view = computed(() => {
	if (!keys.value.length) return undefined;
	const xs = keys.value.map((k) => k.x), zs = keys.value.map((k) => k.z);
	const x0 = Math.min(...xs) - 16, x1 = Math.max(...xs) + 16, z0 = Math.min(...zs) - 16, z1 = Math.max(...zs) + 16;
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
const triangle = computed(() => {
	if (!pose.value) return '';
	const [x, , z] = pose.value, [dx, dz] = dir.value, l = 14 * px.value, w = 7 * px.value;
	return `${x + dx * l},${z + dz * l} ${x - dz * w},${z + dx * w} ${x + dz * w},${z - dx * w}`;
});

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

// Relief, read from the world's region files (on by default: it makes the view readable).
// The world worker lives as long as this panel, so the 3D view reuses its parsed regions and meshes.
const world = tauriWorld();
const mapDir = mapStore().getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');
const showRelief = ref(true), loading = ref(false), error = ref('');
// One relief image per region the corridor crosses: each shows up as soon as it is ready, replacing its old version in place.
const tiles = ref(new Map<string, { url: string; bounds: Bounds }>());
function setTile(rr: string, tile?: { url: string; bounds: Bounds }) {
	const old = tiles.value.get(rr);
	if (old) URL.revokeObjectURL(old.url);
	if (tile) tiles.value.set(rr, tile); else tiles.value.delete(rr);
}
const chunks = computed(() => corridor(props.cutscene));
let timer: ReturnType<typeof setTimeout> | undefined, generation = 0;
async function loadRelief() {
	const id = ++generation, byRegion = new Map<string, number[][]>();
	for (const c of chunks.value) { const rr = `${c[0] >> 5},${c[1] >> 5}`; byRegion.set(rr, [...byRegion.get(rr) ?? [], c]); }
	for (const rr of [...tiles.value.keys()]) if (!byRegion.has(rr)) setTile(rr);
	if (!byRegion.size) { loading.value = false; return; }
	loading.value = true; error.value = '';
	try {
		performance.mark('relief-load');
		for (const [rr, list] of byRegion) {
			const { bounds, blob } = await world.relief(mapDir, list);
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
watch(() => [showRelief.value, JSON.stringify(chunks.value)] as const, () => {
	clearTimeout(timer); generation++;
	if (!showRelief.value) { for (const rr of [...tiles.value.keys()]) setTile(rr); loading.value = false; return; }
	timer = setTimeout(() => void loadRelief(), 250);
}, { immediate: true });
onBeforeUnmount(() => { clearTimeout(timer); generation++; for (const rr of [...tiles.value.keys()]) setTile(rr); world.dispose(); });
</script>

<style scoped>
.top{position:relative;height:100%;overflow:hidden;background:var(--bg-sunken)}
.top svg{display:block;width:100%;height:100%}
.relief{image-rendering:pixelated;opacity:.92}
.grid line{stroke:var(--border-strong);stroke-width:1px;vector-effect:non-scaling-stroke;opacity:.7}
.grid.dark line{stroke:#000;opacity:.22}
.path{fill:none;stroke:var(--kind-cut);stroke-linejoin:round;stroke-linecap:round}
.apath{fill:none;stroke:var(--c);opacity:.85}
.akey{fill:var(--c);stroke:var(--bg-panel);cursor:pointer}
.actor{cursor:pointer}.actor rect{fill:var(--c);stroke:var(--text)}
.ckey{cursor:pointer}.ckey rect{fill:var(--kind-cut);stroke:var(--bg-panel)}.ckey.sel rect{stroke:var(--focus)}
text{fill:var(--text);paint-order:stroke;stroke:var(--bg-panel);stroke-linejoin:round;font-family:var(--font-ui);pointer-events:none}
.cam line{stroke:var(--danger)}.cam polygon{fill:var(--danger)}
.tools{position:absolute;top:8px;right:8px;display:flex;gap:4px}
.notes{position:absolute;left:8px;bottom:8px;right:8px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none}
.note{font-size:var(--fs-cap);color:var(--text-muted);background:var(--bg-panel);border:1px solid var(--border);border-radius:var(--r-chip);padding:2px 6px;max-width:100%}
.note.error{color:var(--danger)}
</style>
