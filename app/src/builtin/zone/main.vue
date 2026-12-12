<template>
	<McSplitter direction="horizontal" class="ed-root" style="--state: var(--kind-trg)">
		<McSplitterPanel :default-size="20" :min-size="14" class="ed-side">
			<div class="ed-bar">
				<McInput v-model="search" :placeholder="$t('builtin.zone.main.search')" :aria-label="$t('builtin.zone.main.search')" class="grow" />
				<McButton variant="primary" icon="add" :aria-label="$t('builtin.zone.main.create')" :title="$t('builtin.zone.main.create')" @click="create()" />
			</div>
			<div class="ed-count ed-muted">{{ $t('builtin.zone.main.count', { n: zones.length }) }}</div>
			<McList class="ed-list">
				<McRow v-for="z in shown" :key="z.id" :selected="z.id === selId" @click="selId = z.id">
					<span class="ed-state" :class="{ off: !z.enabled }" :title="z.enabled ? $t('builtin.zone.main.enabled') : $t('builtin.zone.main.disabled')" />
					<span class="ed-name">{{ z.name }}</span>
					<span class="grow" />
					<span v-if="z.boxes.length > 1" class="mc-chip" :title="$t('builtin.zone.main.boxes', { n: z.boxes.length })">{{ z.boxes.length }}▭</span>
					<span v-if="soundZones.has(z.id)" class="mc-chip" :title="$t('builtin.zone.main.sound')">♪</span>
					<small class="mono ed-muted">#{{ z.id }}</small>
				</McRow>
				<div v-if="zones.length && !shown.length" class="ed-muted ed-pad">{{ $t('builtin.zone.main.noMatch') }}</div>
			</McList>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="52" :min-size="30" class="zn-centre">
			<template v-if="data">
				<WorldView3D v-if="opened3d" v-show="mode3d" ref="view3d" :world="world" :map-dir="mapDir" :home="home" :paint="paint" :grab="grab3d" :click="pick3d" @dblclick="addOnTerrain">
					<template #tools><McButton :size="24" icon="map" :label="$t('components.world.view2d')" @click="mode3d = false" /></template>
					<template #notes>{{ $t('builtin.zone.main.pickHint3d') }}</template>
				</WorldView3D>
				<McWorld2D v-show="!mode3d" ref="view2d" :world="world" :map-dir="mapDir" :chunks="chunks" :fit="fit" :margin="40">
					<template #default="{ px, view }">
						<rect :x="view.x" :y="view.z" :width="view.w" :height="view.h" class="zn-bg" @pointerdown.prevent="down($event)" />
						<g v-for="z in drawn" :key="z.id" :class="{ sel: z.id === selId, off: !z.enabled }">
							<rect v-for="(b, i) in z.boxes" :key="i" v-bind="rect(b)" :rx="2 * px" class="zn-box" />
							<text :x="rect(z.boxes[0]).x + 4 * px" :y="rect(z.boxes[0]).y + 13 * px" :font-size="11 * px" :stroke-width="3 * px" class="zn-label">{{ z.name }} · #{{ z.id }}</text>
						</g>
						<template v-if="selected">
							<rect
								v-for="(b, i) in selected.boxes" :key="`h${i}`" class="zn-handle"
								:x="rect(b).x + rect(b).width - 5 * px" :y="rect(b).y + rect(b).height - 5 * px" :width="10 * px" :height="10 * px" :rx="2 * px" :stroke-width="1.5 * px"
								@pointerdown.stop.prevent="down($event, i)"
							/>
						</template>
					</template>
					<template #empty><McEmpty icon="select_all" :title="$t('builtin.zone.main.emptyTitle')">{{ $t('builtin.zone.main.emptyHint') }}</McEmpty></template>
					<template #tools><McButton :size="24" icon="view_in_ar" :label="$t('components.world.view3d')" @click="mode3d = opened3d = true" /></template>
				</McWorld2D>
				<div v-if="!mode3d && fit.length" class="zn-hintbar"><span class="zn-note">{{ $t('builtin.zone.main.pickHint') }}</span></div>
			</template>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="28" :min-size="20" class="ed-side ed-right">
			<template v-if="selected">
				<header class="ed-head">
					<span class="ed-state" :class="{ off: !selected.enabled }" />
					<b class="ed-name">{{ selected.name }}</b>
					<span class="grow" />
					<span v-if="saveError" class="ed-err" :title="saveError"><McIcon name="error" :size="16" />{{ $t('builtin.zone.main.saveFail') }}</span>
					<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.zone.main.deleteAction')" @click="remove(selected.id)" />
				</header>
				<Inspector :zone="selected" :areas="areasOf(selected.id)" :map="data!" @edit="edit" @add-box="addBox" />
			</template>
			<McEmpty v-else icon="select_all" :title="$t('builtin.zone.main.select')" />
		</McSplitterPanel>
	</McSplitter>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { McButton, McEmpty, McIcon, McInput, McList, McRow, McSplitter, McSplitterHandle, McSplitterPanel, McWorld2D, McWorld3D as WorldView3D } from '@/app/ui';
import { tauriWorld } from '@/app/ui/world/tauri';
import { rayPlane, type Projector } from '@/app/ui/world/camera';
import type { WorldClient } from '@/app/ui/world/client';
import { onShellCommand } from '@/app/shellWatch';
import { useMapEditor } from '@/app/useMapEditor';
import type { ipcCommand } from '@/types';
import { base, block, chunksOf, corners, EDGES, lift, matches, moveCorner, newBox, nextId, norm, pick, pickScreen, rect, resize, shift, size, type Box, type Zone } from './geometry';
import Inspector from './components/Inspector.vue';
import shell from './shell';

const route = useRoute();
const router = useRouter();
const { t, mapDir, data, saveError, save, saveUndoable, ready } = useMapEditor('zone', () => refit());
const world = tauriWorld();

const zones = computed(() => data.value?.zones ?? []);
const selId = ref<number>();
const selected = computed(() => zones.value.find((z) => z.id === selId.value));
const search = ref('');
const shown = computed(() => zones.value.filter((z) => matches(z, search.value)));
const soundAreas = computed(() => data.value?.sounds.areas ?? []);
const soundZones = computed(() => new Set(soundAreas.value.map((a) => a.zone)));
const areasOf = (id: number) => soundAreas.value.filter((a) => a.zone === id).map((a) => a.id);
const footprint = (z: Zone) => z.boxes.reduce((s, b) => s + size(b)[0] * size(b)[2], 0);
// Biggest first so a small zone inside a big one stays visible; the selected one is on top.
const drawn = computed(() => [...zones.value].sort((a, b) => Number(a.id === selId.value) - Number(b.id === selId.value) || footprint(b) - footprint(a)));

const mode3d = ref(false);
const opened3d = ref(false);
const view2d = ref<InstanceType<typeof McWorld2D>>();
const view3d = ref<InstanceType<typeof WorldView3D>>();
// Framing only moves when zones are loaded or created: dragging must not rescale the view under the pointer.
const fit = shallowRef<number[][]>([]);
const home = shallowRef<number[][]>([]);
const chunks = shallowRef<number[][]>([]);

function refit() {
	const pts = zones.value.flatMap((z) => z.boxes).flatMap(corners);
	fit.value = pts.map((p) => [p[0], p[2]]);
	home.value = pts;
	chunks.value = chunksOf(zones.value);
}

const changed = () => {
	chunks.value = chunksOf(zones.value);
	void save();
};
const edit = (fn: (z: Zone) => void) => {
	if (!selected.value) return;
	fn(selected.value);
	changed();
};

function centre(): [number, number] {
	const r = (view2d.value?.$el as HTMLElement | undefined)?.getBoundingClientRect();
	if (r?.width && fit.value.length) {
		const [x, z] = view2d.value!.toWorld(r.left + r.width / 2, r.top + r.height / 2);
		return [block(x), block(z)];
	}
	if (!fit.value.length) return [0, 0];
	const [xs, zs] = [0, 1].map((a) => fit.value.map((p) => p[a]));
	return [block((Math.min(...xs) + Math.max(...xs)) / 2), block((Math.min(...zs) + Math.max(...zs)) / 2)];
}

function add(box: Box) {
	const id = nextId(zones.value);
	data.value!.zones.push({ id, name: `${t('builtin.zone.main.insp.zone')} ${id}`, boxes: [box], detect: 'body', enabled: true });
	selId.value = id;
	refit();
	void save();
}

function create() {
	const [x, z] = centre();
	add(newBox(x - 4, selected.value ? norm(selected.value.boxes[0]).y0 : 64, z - 4));
}

const addBox = () => edit((z) => {
	const last = z.boxes.at(-1)!;
	z.boxes.push(shift([last], size(last)[0] + 1, 0)[0]);
});

function remove(id: number) {
	const name = zones.value.find((z) => z.id === id)?.name ?? String(id);
	data.value!.zones = data.value!.zones.filter((z) => z.id !== id);
	if (selId.value === id) selId.value = undefined;
	refit();
	void saveUndoable(t('builtin.zone.main.deleted', { name }));
}

// 2D drag: on a zone it moves every box (whole blocks), on a corner square it resizes that box.
type Drag = { id: number; index?: number; from: number[]; boxes: Box[]; moved: boolean };
let drag: Drag | undefined;
const DRAG_EVENTS = [['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const;

function at(e: PointerEvent) {
	const [x, z] = view2d.value!.toWorld(e.clientX, e.clientY);
	return [block(x), block(z)];
}

function down(e: PointerEvent, index?: number) {
	const p = at(e);
	const z = index === undefined ? pick(zones.value, p[0], p[1], selId.value) : selected.value;
	selId.value = z?.id;
	if (!z) return;
	drag = { id: z.id, index, from: p, boxes: z.boxes.map((b) => ({ ...b })), moved: false };
	for (const [name, fn] of DRAG_EVENTS) window.addEventListener(name, fn);
}

function move(e: PointerEvent) {
	const z = zones.value.find((x) => x.id === drag?.id);
	if (!drag || !z) return;
	const p = at(e);
	const dx = p[0] - drag.from[0];
	const dz = p[1] - drag.from[1];
	if (!dx && !dz && !drag.moved) return;
	drag.moved = true;
	if (drag.index === undefined) {
		z.boxes = shift(drag.boxes, dx, dz);
		return;
	}
	const n = norm(drag.boxes[drag.index]);
	z.boxes[drag.index] = resize(drag.boxes[drag.index], n.x1 + dx, n.z1 + dz);
}

function up() {
	for (const [name, fn] of DRAG_EVENTS) window.removeEventListener(name, fn);
	if (drag?.moved) changed();
	drag = undefined;
}

// 3D: a square per corner resizes its box (Alt: the height), a disc at the centre of the bottom face moves it (Alt: up and down).
type Handle = { box: number; corner?: number; point: ReturnType<typeof base> };
const handles = (z: Zone): Handle[] => z.boxes.flatMap((b, box) => [...corners(b).map((point, corner) => ({ box, corner, point })), { box, point: base(b) }]);

function paint(ctx: CanvasRenderingContext2D, project: Projector) {
	const v = view3d.value!;
	const on = v.color('--kind-trg');
	const off = v.color('--text-faint');
	for (const z of drawn.value) {
		const current = z.id === selId.value;
		ctx.strokeStyle = z.enabled ? on : off;
		ctx.lineWidth = current ? 3 : 1.5;
		ctx.globalAlpha = current ? 1 : 0.6;
		ctx.setLineDash(z.enabled ? [] : [5, 4]);
		for (const b of z.boxes) {
			const c = corners(b).map((p) => project(...p));
			ctx.beginPath();
			for (const [i, j] of EDGES) {
				if (!c[i] || !c[j]) continue;
				ctx.moveTo(...(c[i] as [number, number]));
				ctx.lineTo(...(c[j] as [number, number]));
			}
			ctx.stroke();
		}
	}
	ctx.globalAlpha = 1;
	ctx.setLineDash([]);
	if (!selected.value) return;
	ctx.lineWidth = 2;
	ctx.strokeStyle = v.color('--bg-panel');
	ctx.fillStyle = selected.value.enabled ? on : off;
	for (const h of handles(selected.value)) {
		const s = project(...h.point);
		if (!s) continue;
		ctx.beginPath();
		if (h.corner === undefined) ctx.arc(s[0], s[1], 6, 0, Math.PI * 2);
		else ctx.rect(s[0] - 5, s[1] - 5, 10, 10);
		ctx.fill();
		ctx.stroke();
	}
}

function pick3d(x: number, y: number) {
	const project = view3d.value!.project();
	const projected = zones.value.flatMap((z) => z.boxes.map((b) => ({ id: z.id, points: corners(b).map((p) => project(...p)) })));
	selId.value = pickScreen(projected, x, y, selId.value);
}

// The handle of the selected zone drawn within 9 px of (x, y), nearest first.
function handleAt(x: number, y: number): Handle | undefined {
	if (!selected.value) return;
	const project = view3d.value!.project();
	let best: Handle | undefined;
	let distance = 9;
	for (const h of handles(selected.value)) {
		const s = project(...h.point);
		const d = s ? Math.hypot(s[0] - x, s[1] - y) : Infinity;
		if (d > distance) continue;
		distance = d;
		best = h;
	}
	return best;
}

const same = (a: Box, b: Box) => (Object.keys(a) as (keyof Box)[]).every((k) => a[k] === b[k]);

// Dragged in the horizontal plane at the handle's height, or with Alt in the vertical plane facing the eye.
function grab3d(x: number, y: number, e: PointerEvent) {
	const h = handleAt(x, y);
	const z = selected.value;
	const v = view3d.value!;
	if (!h || !z) return;
	const pose = v.viewPose();
	const vertical = e.altKey;
	const start = { ...z.boxes[h.box] };
	const normal = vertical ? [h.point[0] - pose[0], 0, h.point[2] - pose[2]] : [0, 1, 0];
	const ray = v.screenRay(x, y, pose);
	const from = rayPlane(ray.origin, ray.dir, h.point, normal);
	let moved = false;
	return {
		move(x: number, y: number) {
			// Without a plane to slide on (eye right above the handle with Alt), the press only holds the view still.
			const r = v.screenRay(x, y, pose);
			const to = from && rayPlane(r.origin, r.dir, h.point, normal);
			if (!from || !to) return;
			const p = to.map((c, i) => c - from[i] + h.point[i]);
			const d = p.map((c, i) => Math.round(c - h.point[i]));
			let box: Box;
			if (h.corner !== undefined) box = moveCorner(start, h.corner, p, vertical ? 'y' : 'xz');
			else box = vertical ? lift(start, d[1]) : shift([start], d[0], d[2])[0];
			if (same(box, z.boxes[h.box])) return;
			z.boxes[h.box] = box;
			moved = true;
		},
		end() {
			if (moved) changed();
		},
	};
}

function addOnTerrain({ hit }: { hit?: Awaited<ReturnType<WorldClient['ray']>> }) {
	if (!hit) return;
	const [x, y, z] = hit.block.map((c, i) => c + hit.face[i]);
	add(newBox(x - 4, y, z - 4));
}

watch([data, selId], () => view3d.value?.invalidate(), { deep: true });

// ?id=<n> (from a clicked overlay label) selects that zone.
const openId = async (id: unknown) => {
	await ready();
	if (id !== undefined && zones.value.some((z) => z.id === Number(id))) selId.value = Number(id);
};
watch(() => route.query.id, openId);
onBeforeMount(() => void openId(route.query.id));

const box = ({ p1, p2 }: { p1: number[], p2: number[] }): Box => ({ x1: p1[0], y1: p1[1], z1: p1[2], x2: p2[0], y2: p2[1], z2: p2[2] });

const newCommand = async (d: ipcCommand) => {
	if (d.ret.command !== shell.name) return;
	if (d.ret.data?.type === 'open') {
		void router.replace({ query: { id: String(d.ret.data.id) } });
		return;
	}
	await ready();
	if (!data.value || !d.ret.data) return;
	const r = d.ret.data;
	const z = zones.value.find((e) => e.id === r.id);
	if (r.type === 'set-enabled' && z) z.enabled = r.enabled;
	else if (r.type === 'delete' && z) return remove(r.id);
	else if (r.type === 'set-box' && z?.boxes[r.index]) z.boxes[r.index] = box(r.coordinates);
	else if (r.type === 'add-box' && z) z.boxes.push(box(r.coordinates));
	else if (!r.type) return add(box(r.coordinates));
	else return;
	refit();
	void save();
};

const offShell = onShellCommand(newCommand);
onBeforeUnmount(() => {
	offShell();
	up();
	world.dispose();
});
</script>

<style scoped>
.zn-centre { position: relative; min-height: 0; }
.zn-hintbar { position: absolute; left: 8px; bottom: 32px; pointer-events: none; }
.zn-note { font-size: var(--fs-cap); color: var(--text-muted); background: var(--bg-panel); border: 1px solid var(--border); border-radius: var(--r-chip); padding: 2px 6px; }
.zn-bg { fill: transparent; cursor: default; }
.zn-box { fill: color-mix(in srgb, var(--kind-trg) 16%, transparent); stroke: var(--kind-trg); stroke-width: 1.5px; vector-effect: non-scaling-stroke; pointer-events: none; }
.off .zn-box { fill: color-mix(in srgb, var(--text-faint) 12%, transparent); stroke: var(--text-faint); stroke-dasharray: 4 3; }
.sel .zn-box { fill: color-mix(in srgb, var(--kind-trg) 30%, transparent); stroke-width: 2.5px; }
.zn-label { font-family: var(--font-ui); font-weight: 600; fill: var(--text); paint-order: stroke; stroke: var(--bg-sunken); pointer-events: none; }
.zn-handle { fill: var(--bg-panel); stroke: var(--kind-trg); cursor: nwse-resize; }
</style>
