<template>
	<McWorld3D ref="view" :world="world" :map-dir="mapDir" :home="home" :pose="preview ? playhead() : undefined" :paint="paint" :grab="grab" :click="pick" @dblclick="addOnTerrain" @navigate="preview = false">
		<template #tools>
			<McButton :size="24" icon="map" :label="$t('components.world.view2d')" @click="$emit('top')" />
			<McButton :size="24" icon="photo_camera" :label="$t('builtin.cutscene.seq.keyFromView')" :disabled="!cameraKey" @click="keyFromView" />
			<McButton :size="24" icon="videocam" :variant="preview ? 'primary' : 'secondary'" :label="$t('builtin.cutscene.seq.cameraPreview')" :aria-pressed="preview" @click="preview = !preview" />
		</template>
		<template #notes>{{ $t('builtin.cutscene.seq.worldHint') }}</template>
	</McWorld3D>
</template>
<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { McButton, McWorld3D } from '@/app/ui';
import { frames, prepare, sample } from '@/app/core/gen/cutscene';
import { EYE_HEIGHT } from '@/app/core/mapFile';
import type { Pose } from '@/app/core/gen/cutscene';
import type { Projector } from '@/app/ui/world/camera';
import { rayPlane } from '@/app/ui/world/camera';
import type { WorldClient } from '@/app/ui/world/client';
import type { Actor, Cutscene, Key, Rig, Selection } from '../interface';
import { actorColor } from '../timeline';
import { rigEdges } from '../world3d';

const props = defineProps<{ cutscene: Cutscene; rigs: Rig[]; time: number; selection: Selection; world: WorldClient; mapDir: string }>();
const emit = defineEmits<{ select: [selection: Selection]; top: []; addKey: [position: { point: number[]; rotation: number[] }] }>();
const view = ref<InstanceType<typeof McWorld3D>>();
const preview = ref(false);
const keysOf = (cutscene: Cutscene) => [...cutscene.camera.keys, ...cutscene.actors.flatMap((actor) => actor.keys)];
// Framed again only for another cutscene, not at each key edit.
const home = shallowRef(keysOf(props.cutscene).map((k) => [k.x, k.y, k.z]));
watch(() => props.cutscene, (c) => { home.value = keysOf(c).map((k) => [k.x, k.y, k.z]); });
const allFrames = computed(() => props.cutscene.camera.keys.length ? frames(props.cutscene) : []);
const shots = computed(() => {
	const cuts = new Set(props.cutscene.camera.keys.filter((k) => k.cut).map((k) => Math.round(k.t * 20))), out: number[][][] = [[]];
	allFrames.value.forEach((p, i) => { if (cuts.has(i) && i) out.push([]); out.at(-1)!.push([p[0], p[1], p[2]]); });
	return out;
});
const actorPaths = computed(() => props.cutscene.actors.map((actor) => {
	if (actor.keys.length < 2) return [];
	const ks = prepare(actor.keys), points: number[][] = [];
	for (let i = Math.round(ks[0].t * 20); i <= Math.round(ks.at(-1)!.t * 20); i++) { const p = sample(ks, i / 20, false); points.push([p[0], p[1], p[2]]); }
	return points;
}));

function playhead(): Pose | undefined { return allFrames.value[Math.min(allFrames.value.length - 1, Math.max(0, Math.round(props.time * 20)))]; }
function actorBox(actor: Actor) {
	if (!actor.keys.length || props.time < (actor.from ?? 0) || props.time > (typeof actor.to === 'number' ? actor.to : Infinity)) return;
	const [x, y, z] = sample(prepare(actor.keys), props.time, false);
	return [[x - .3, y, z], [x + .3, y, z], [x + .3, y + 1.8, z], [x - .3, y + 1.8, z], [x - .3, y, z]];
}
function frustum() {
	const pose = playhead();
	if (!pose || preview.value) return;
	const [x, y, z, ry, rx] = pose, a = ry * Math.PI / 180, b = rx * Math.PI / 180;
	const dx = -Math.sin(a) * Math.cos(b), dy = -Math.sin(b), dz = Math.cos(a) * Math.cos(b), right = [Math.cos(a), Math.sin(a)];
	return [[x, y, z], [x + dx * 3 + right[0], y + dy * 3 + .7, z + dz * 3 + right[1]], [x + dx * 3 - right[0], y + dy * 3 + .7, z + dz * 3 - right[1]], [x, y, z]];
}
const isKey = (key: Key) => props.selection.kind === 'key' && props.selection.key === key;

function paint(ctx: CanvasRenderingContext2D, project: Projector) {
	const color = (token: string) => view.value!.color(token);
	const line = (points: number[][], stroke: string, dash: number[] = [], fill?: string) => {
		ctx.beginPath(); ctx.setLineDash(dash); ctx.strokeStyle = stroke; ctx.lineWidth = 2;
		let open = false;
		for (const p of points) {
			const s = project(p[0], p[1], p[2]);
			if (!s) { open = false; continue; }
			if (open) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]);
			open = true;
		}
		if (fill) { ctx.globalAlpha = .25; ctx.fillStyle = fill; ctx.fill(); ctx.globalAlpha = 1; }
		ctx.stroke(); ctx.setLineDash([]);
	};
	const panel = color('--bg-panel');
	for (const shot of shots.value) line(shot, color('--kind-cut'));
	props.cutscene.actors.forEach((actor, i) => {
		const c = color(actorColor(i));
		line(actorPaths.value[i], c, [4, 3]);
		for (const key of actor.keys) {
			const s = project(key.x, key.y, key.z);
			if (!s) continue;
			ctx.beginPath(); ctx.arc(s[0], s[1], isKey(key) ? 7 : 5, 0, Math.PI * 2);
			ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = panel; ctx.stroke();
		}
		const box = actorBox(actor), rig = props.rigs.find((r) => r.id === actor.rig);
		if (box && rig) for (const edge of rigEdges(actor, rig, props.time)) line(edge, c);
		else if (box) line(box, c, [], c);
	});
	for (const key of props.cutscene.camera.keys) {
		const s = project(key.x, key.y, key.z);
		if (!s) continue;
		ctx.fillStyle = color('--kind-cut'); ctx.fillRect(s[0] - 5, s[1] - 5, 10, 10);
		ctx.lineWidth = isKey(key) ? 3 : 2; ctx.strokeStyle = isKey(key) ? color('--focus') : panel; ctx.strokeRect(s[0] - 5, s[1] - 5, 10, 10);
	}
	const f = frustum();
	if (f) line(f, color('--danger'));
}

/** The key drawn within 8 px of (x, y), nearest first. */
function keyAt(x: number, y: number, project = view.value!.project()) {
	let best: { key: Key; actor?: Actor } | undefined, bestDistance = 8;
	const near = (key: Key, actor?: Actor) => {
		const s = project(key.x, key.y, key.z), d = s ? Math.hypot(s[0] - x, s[1] - y) : Infinity;
		if (d <= bestDistance) { bestDistance = d; best = { key, actor }; }
	};
	for (const key of props.cutscene.camera.keys) near(key);
	for (const actor of props.cutscene.actors) for (const key of actor.keys) near(key, actor);
	return best;
}
function pick(x: number, y: number) {
	const project = view.value!.project(), hit = keyAt(x, y, project);
	let best: Selection | undefined = hit && { kind: 'key', ...hit };
	if (!best) for (const actor of props.cutscene.actors) {
		const box = actorBox(actor)?.map((p) => project(p[0], p[1], p[2])).filter((p) => !!p);
		if (box?.length && x >= Math.min(...box.map((p) => p[0])) && x <= Math.max(...box.map((p) => p[0])) && y >= Math.min(...box.map((p) => p[1])) && y <= Math.max(...box.map((p) => p[1]))) best = { kind: 'actor', actor };
	}
	if (best) emit('select', best);
}

// Key edits round like the inspector inputs (step 0.1); yaw is kept in [-180, 180).
const round = (v: number) => Math.round(v * 10) / 10, wrap = (deg: number) => ((deg + 180) % 360 + 360) % 360 - 180;
/** Press on a key: it is dragged in the horizontal plane at its height, or with Alt in the vertical plane facing the eye. */
function grab(x: number, y: number, e: PointerEvent) {
	const hit = keyAt(x, y), v = view.value!;
	if (!hit) return;
	const pose = v.viewPose(), { key } = hit, point = [key.x, key.y, key.z], normal = e.altKey ? [key.x - pose[0], 0, key.z - pose[2]] : [0, 1, 0];
	const { origin, dir } = v.screenRay(x, y, pose), at = rayPlane(origin, dir, point, normal);
	// Without a plane to slide on (eye right above the key with Alt), the drag only selects.
	const offset = at ? point.map((p, i) => p - at[i]) : [];
	let selected = false;
	return {
		move(x: number, y: number) {
			if (!selected) { selected = true; emit('select', { kind: 'key', key, actor: hit.actor }); }
			if (!offset.length) return;
			const ray = v.screenRay(x, y, pose), to = rayPlane(ray.origin, ray.dir, point, normal);
			if (!to) return;
			const p = to.map((c, i) => round(c + offset[i]));
			if (normal[1]) { key.x = p[0]; key.z = p[2]; } else key.y = p[1];
			v.invalidate();
		},
	};
}
/** Double click on the terrain: a key on the selected track at the playhead, through the inspector's add-key path. */
function addOnTerrain({ x, y, hit }: { x: number; y: number; hit?: Awaited<ReturnType<WorldClient['ray']>> }) {
	if (!hit || keyAt(x, y)) return;
	const v = view.value!, pose = v.viewPose(), { origin, dir } = v.screenRay(x, y, pose);
	// Feet on the floor of the cell the ray came from, a little off a wall it hit; addKey lifts camera keys to eye height.
	const at = origin.map((c, i) => c + dir[i] * hit.t + hit.face[i] * .3), feet = hit.block[1] + hit.face[1];
	const s = props.selection, rotation = s.kind === 'key' ? [s.key.rx, s.key.ry] : [round(wrap(pose[3])), 0];
	emit('addKey', { point: [round(at[0]), feet + EYE_HEIGHT, round(at[2])], rotation });
}
const cameraKey = computed(() => props.selection.kind === 'key' && !props.selection.actor ? props.selection.key : undefined);
/** The selected camera key takes the eye pose of the view (orbit, fly or camera preview). */
function keyFromView() {
	const key = cameraKey.value, [x, y, z, yaw, pitch] = view.value!.viewPose();
	if (key) Object.assign(key, { x: round(x), y: round(y), z: round(z), rx: round(wrap(yaw)), ry: round(pitch) });
}

watch([() => props.time, () => props.selection, preview, () => props.cutscene, () => props.rigs], () => view.value?.invalidate(), { deep: true });
</script>
