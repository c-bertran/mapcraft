<template>
	<McWorld3D
		ref="view" :world="world" :map-dir="mapDir" :home="home" :pose="preview ? playhead() : undefined"
		:paint="paint" :grab="grab" :click="pick" @dblclick="addOnTerrain" @navigate="preview = false"
	>
		<template #tools>
			<McButton :size="24" icon="map" :label="$t('components.world.view2d')" @click="$emit('top')" />
			<McButton :size="24" icon="photo_camera" :label="s('keyFromView')" :disabled="!cameraKey" @click="keyFromView" />
			<McButton :size="24" icon="videocam" :variant="preview ? 'primary' : 'secondary'" :label="s('cameraPreview')" :aria-pressed="preview" @click="preview = !preview" />
		</template>
		<template #notes>{{ s('worldHint') }}</template>
	</McWorld3D>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { McButton, McWorld3D } from '@/app/ui';
import { EYE_HEIGHT } from '@/app/core/mapFile';
import type { Projector } from '@/app/ui/world/camera';
import { rayPlane } from '@/app/ui/world/camera';
import type { WorldClient } from '@/app/ui/world/client';
import { useSeq, type Actor, type Cutscene, type Key, type Position, type Rig, type Selection } from '../interface';
import { actorPath, actorPose, framesOf, shotsOf } from '../paths';
import { actorColor } from '../timeline';
import { rigEdges } from '../world3d';

const props = defineProps<{ cutscene: Cutscene; rigs: Rig[]; time: number; selection: Selection; world: WorldClient; mapDir: string }>();
const emit = defineEmits<{ select: [selection: Selection]; top: []; addKey: [position: Position] }>();
const s = useSeq();
const view = ref<InstanceType<typeof McWorld3D>>();
const preview = ref(false);

const keysOf = (cutscene: Cutscene) => [...cutscene.camera.keys, ...cutscene.actors.flatMap((actor) => actor.keys)];
const home = shallowRef(keysOf(props.cutscene).map((k) => [k.x, k.y, k.z]));
watch(() => props.cutscene, (c) => { home.value = keysOf(c).map((k) => [k.x, k.y, k.z]); });

const allFrames = computed(() => framesOf(props.cutscene));
const shots = computed(() => shotsOf(props.cutscene, (p) => [p[0], p[1], p[2]]));
const actorPaths = computed(() => props.cutscene.actors.map((actor) => actorPath(actor).map((p) => [p[0], p[1], p[2]])));
const cameraKey = computed(() => props.selection.kind === 'key' && !props.selection.actor ? props.selection.key : undefined);
const isKey = (key: Key) => props.selection.kind === 'key' && props.selection.key === key;
const playhead = () => allFrames.value[Math.min(allFrames.value.length - 1, Math.max(0, Math.round(props.time * 20)))];

function actorBox(actor: Actor) {
	const pose = actorPose(actor, props.time);
	if (!pose) return;
	const [x, y, z] = pose;
	return [[x - .3, y, z], [x + .3, y, z], [x + .3, y + 1.8, z], [x - .3, y + 1.8, z], [x - .3, y, z]];
}

function frustum() {
	const pose = playhead();
	if (!pose || preview.value) return;
	const [x, y, z, yaw, pitch] = pose;
	const a = yaw * Math.PI / 180;
	const b = pitch * Math.PI / 180;
	const dx = -Math.sin(a) * Math.cos(b);
	const dy = -Math.sin(b);
	const dz = Math.cos(a) * Math.cos(b);
	const right = [Math.cos(a), Math.sin(a)];
	const corner = (sign: number) => [x + dx * 3 + sign * right[0], y + dy * 3 + .7, z + dz * 3 + sign * right[1]];
	return [[x, y, z], corner(1), corner(-1), [x, y, z]];
}

function paint(ctx: CanvasRenderingContext2D, project: Projector) {
	const color = (token: string) => view.value!.color(token);
	const panel = color('--bg-panel');
	const line = (points: number[][], stroke: string, dash: number[] = [], fill?: string) => {
		ctx.beginPath();
		ctx.setLineDash(dash);
		ctx.strokeStyle = stroke;
		ctx.lineWidth = 2;
		let open = false;
		for (const p of points) {
			const screen = project(p[0], p[1], p[2]);
			if (!screen) {
				open = false;
				continue;
			}
			if (open) ctx.lineTo(screen[0], screen[1]);
			else ctx.moveTo(screen[0], screen[1]);
			open = true;
		}
		if (fill) {
			ctx.globalAlpha = .25;
			ctx.fillStyle = fill;
			ctx.fill();
			ctx.globalAlpha = 1;
		}
		ctx.stroke();
		ctx.setLineDash([]);
	};
	for (const shot of shots.value) line(shot, color('--kind-cut'));
	props.cutscene.actors.forEach((actor, i) => {
		const c = color(actorColor(i));
		line(actorPaths.value[i], c, [4, 3]);
		for (const key of actor.keys) {
			const screen = project(key.x, key.y, key.z);
			if (!screen) continue;
			ctx.beginPath();
			ctx.arc(screen[0], screen[1], isKey(key) ? 7 : 5, 0, Math.PI * 2);
			ctx.fillStyle = c;
			ctx.fill();
			ctx.lineWidth = 2;
			ctx.strokeStyle = panel;
			ctx.stroke();
		}
		const box = actorBox(actor);
		const rig = props.rigs.find((r) => r.id === actor.rig);
		if (box && rig) rigEdges(actor, rig, props.time).forEach((edge) => line(edge, c));
		else if (box) line(box, c, [], c);
	});
	for (const key of props.cutscene.camera.keys) {
		const screen = project(key.x, key.y, key.z);
		if (!screen) continue;
		ctx.fillStyle = color('--kind-cut');
		ctx.fillRect(screen[0] - 5, screen[1] - 5, 10, 10);
		ctx.lineWidth = isKey(key) ? 3 : 2;
		ctx.strokeStyle = isKey(key) ? color('--focus') : panel;
		ctx.strokeRect(screen[0] - 5, screen[1] - 5, 10, 10);
	}
	const f = frustum();
	if (f) line(f, color('--danger'));
}

/** The key drawn within 8 px of (x, y), nearest first. */
function keyAt(x: number, y: number, project = view.value!.project()) {
	let best: { key: Key; actor?: Actor } | undefined;
	let bestDistance = 8;
	const near = (key: Key, actor?: Actor) => {
		const screen = project(key.x, key.y, key.z);
		const d = screen ? Math.hypot(screen[0] - x, screen[1] - y) : Infinity;
		if (d > bestDistance) return;
		bestDistance = d;
		best = { key, actor };
	};
	props.cutscene.camera.keys.forEach((key) => near(key));
	props.cutscene.actors.forEach((actor) => actor.keys.forEach((key) => near(key, actor)));
	return best;
}

function pick(x: number, y: number) {
	const project = view.value!.project();
	const hit = keyAt(x, y, project);
	if (hit) {
		emit('select', { kind: 'key', ...hit });
		return;
	}
	for (const actor of props.cutscene.actors) {
		const box = actorBox(actor)?.map((p) => project(p[0], p[1], p[2])).filter((p) => !!p);
		if (!box?.length) continue;
		const xs = box.map((p) => p[0]);
		const ys = box.map((p) => p[1]);
		if (x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys)) emit('select', { kind: 'actor', actor });
	}
}

const round = (v: number) => Math.round(v * 10) / 10;
const wrap = (deg: number) => ((deg + 180) % 360 + 360) % 360 - 180;

/** Press on a key: it is dragged in the horizontal plane at its height, or with Alt in the vertical plane facing the eye. */
function grab(x: number, y: number, e: PointerEvent) {
	const hit = keyAt(x, y);
	if (!hit) return;
	const v = view.value!;
	const pose = v.viewPose();
	const { key } = hit;
	const point = [key.x, key.y, key.z];
	const normal = e.altKey ? [key.x - pose[0], 0, key.z - pose[2]] : [0, 1, 0];
	const { origin, dir } = v.screenRay(x, y, pose);
	const at = rayPlane(origin, dir, point, normal);
	// Without a plane to slide on (eye right above the key with Alt), the drag only selects
	const offset = at ? point.map((p, i) => p - at[i]) : [];
	let selected = false;
	return {
		move(x: number, y: number) {
			if (!selected) {
				selected = true;
				emit('select', { kind: 'key', key, actor: hit.actor });
			}
			if (!offset.length) return;
			const ray = v.screenRay(x, y, pose);
			const to = rayPlane(ray.origin, ray.dir, point, normal);
			if (!to) return;
			const p = to.map((c, i) => round(c + offset[i]));
			if (normal[1]) {
				key.x = p[0];
				key.z = p[2];
			} else {
				key.y = p[1];
			}
			v.invalidate();
		},
	};
}

/** Double click on the terrain: a key on the selected track at the playhead, through the add-key path of the inspector. */
function addOnTerrain({ x, y, hit }: { x: number; y: number; hit?: Awaited<ReturnType<WorldClient['ray']>> }) {
	if (!hit || keyAt(x, y)) return;
	const v = view.value!;
	const pose = v.viewPose();
	const { origin, dir } = v.screenRay(x, y, pose);
	const at = origin.map((c, i) => c + dir[i] * hit.t + hit.face[i] * .3);
	const feet = hit.block[1] + hit.face[1];
	const sel = props.selection;
	const rotation = sel.kind === 'key' ? [sel.key.rx, sel.key.ry] : [round(wrap(pose[3])), 0];
	emit('addKey', { point: [round(at[0]), feet + EYE_HEIGHT, round(at[2])], rotation });
}

/** The selected camera key takes the eye pose of the view (orbit, fly or camera preview). */
function keyFromView() {
	const key = cameraKey.value;
	const [x, y, z, yaw, pitch] = view.value!.viewPose();
	if (key) Object.assign(key, { x: round(x), y: round(y), z: round(z), rx: round(wrap(yaw)), ry: round(pitch) });
}

watch([() => props.time, () => props.selection, preview, () => props.cutscene, () => props.rigs], () => view.value?.invalidate(), { deep: true });
</script>
