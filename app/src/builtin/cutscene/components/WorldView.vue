<template>
	<div ref="root" class="world" tabindex="0" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="drag = undefined" @wheel.prevent="wheel" @contextmenu.prevent @keydown="fly" @dblclick="addOnTerrain">
		<canvas ref="canvas" />
		<canvas ref="overlay" />
		<div class="tools">
			<McButton :size="24" icon="map" :label="$t('builtin.cutscene.seq.view2d')" @click="$emit('top')" />
			<McButton :size="24" icon="photo_camera" :label="$t('builtin.cutscene.seq.keyFromView')" :disabled="!cameraKey" @click="keyFromView" />
			<McButton :size="24" icon="videocam" :variant="preview ? 'primary' : 'secondary'" :label="$t('builtin.cutscene.seq.cameraPreview')" :aria-pressed="preview" @click="preview = !preview" />
			<McTooltip :text="$t('builtin.cutscene.seq.refresh')"><McButton :size="24" icon="refresh" :loading="loading" :aria-label="$t('builtin.cutscene.seq.refresh')" @click="load(true)" /></McTooltip>
		</div>
		<div class="notes"><span v-if="error" class="note error">{{ $t('builtin.cutscene.seq.reliefError') }} : {{ error }}</span><span class="note">{{ $t('builtin.cutscene.seq.worldHint') }}</span></div>
	</div>
</template>
<script setup lang="ts">
// Rendering stays out of Vue reactivity: inputs mark the frame dirty, one requestAnimationFrame draws GL and overlay.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { McButton, McTooltip } from '@/app/ui';
import { frames, prepare, sample } from '@/app/core/gen/cutscene';
import { EYE_HEIGHT } from '@/app/core/mapFile';
import type { Pose } from '@/app/core/gen/cutscene';
import { chunksNear } from '@/app/core/world/scene';
import type { Actor, Cutscene, Key, Rig, Selection } from '../interface';
import { actorColor } from '../timeline';
import { cameraViewMatrix, projector, rayPlane, rigEdges, screenRay } from '../world3d';
import type { WorldClient } from '../world/client';
import { worldRenderer } from '../world/gl';

const props = defineProps<{ cutscene: Cutscene; rigs: Rig[]; time: number; selection: Selection; world: WorldClient; mapDir: string }>();
const emit = defineEmits<{ select: [selection: Selection]; top: []; addKey: [position: { point: number[]; rotation: number[] }] }>();
const root = ref<HTMLElement>(), canvas = ref<HTMLCanvasElement>(), overlay = ref<HTMLCanvasElement>();
const preview = ref(false), loading = ref(false), error = ref('');
// Terrain within WINDOW blocks of the point looked at; it follows once that point moves STEP blocks away.
const WINDOW = 160, STEP = 32;
const allKeys = computed(() => [...props.cutscene.camera.keys, ...props.cutscene.actors.flatMap((actor) => actor.keys)]);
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

let renderer: ReturnType<typeof worldRenderer> | undefined, frame = 0, width = 1, height = 1, ratio = 1;
let target = [0, 64, 0], yaw = -45, pitch = 30, distance = 80, generation = 0, first = false, textured = false;
let colors: Record<string, string> = {}, resize: ResizeObserver | undefined, theme: MutationObserver | undefined;
let center: number[] | undefined, follower: ReturnType<typeof setTimeout> | undefined;
const invalidate = () => { frame ||= requestAnimationFrame(draw); };

function playhead(): Pose | undefined { return allFrames.value[Math.min(allFrames.value.length - 1, Math.max(0, Math.round(props.time * 20)))]; }
function focus() { const pose = playhead(); return preview.value && pose ? [pose[0], pose[2]] : [target[0], target[2]]; }
function home() {
	const keys = allKeys.value;
	if (!keys.length) return;
	const xs = keys.map((k) => k.x), zs = keys.map((k) => k.z);
	target = [(Math.min(...xs) + Math.max(...xs)) / 2, keys.reduce((s, k) => s + k.y, 0) / keys.length, (Math.min(...zs) + Math.max(...zs)) / 2];
	distance = Math.max(40, Math.min(WINDOW, Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)));
}
function viewPose(): Pose {
	const pose = playhead();
	if (preview.value && pose) return pose;
	const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
	return [target[0] + Math.sin(y) * Math.cos(p) * distance, target[1] + Math.sin(p) * distance, target[2] - Math.cos(y) * Math.cos(p) * distance, yaw, pitch];
}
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
const color = (token: string) => colors[token] ??= (root.value ? getComputedStyle(root.value).getPropertyValue(token.replace(/^var\((.+)\)$/, '$1')).trim() : '') || '#888';

function draw() {
	frame = 0;
	if (!renderer || !overlay.value || !root.value?.offsetParent) return; // hidden behind the 2D view: drawn again when shown
	const m = cameraViewMatrix(viewPose());
	renderer.draw(m);
	const ctx = overlay.value.getContext('2d')!, project = projector(m, width, height);
	ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
	ctx.clearRect(0, 0, width, height);
	ctx.lineJoin = ctx.lineCap = 'round';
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
	const [fx, fz] = focus();
	if (center && !follower && Math.hypot(fx - center[0], fz - center[1]) > STEP) follower = setTimeout(() => { follower = undefined; void load(false); }, 100);
	if (first && renderer.size()) { first = false; performance.measure('world first frame', 'world-load'); console.debug('[world] first frame', Math.round(performance.now() - start), 'ms'); }
}
let start = 0;

/** The key drawn within 8 px of (x, y), nearest first. */
function keyAt(x: number, y: number, project = projector(cameraViewMatrix(viewPose()), width, height)) {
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
	const project = projector(cameraViewMatrix(viewPose()), width, height), hit = keyAt(x, y, project);
	let best: Selection | undefined = hit && { kind: 'key', ...hit };
	if (!best) for (const actor of props.cutscene.actors) {
		const box = actorBox(actor)?.map((p) => project(p[0], p[1], p[2])).filter((p) => !!p);
		if (box?.length && x >= Math.min(...box.map((p) => p[0])) && x <= Math.max(...box.map((p) => p[0])) && y >= Math.min(...box.map((p) => p[1])) && y <= Math.max(...box.map((p) => p[1]))) best = { kind: 'actor', actor };
	}
	if (best) emit('select', best);
}

async function load(reset: boolean) {
	const id = ++generation;
	if (!allKeys.value.length || !renderer) return;
	loading.value = true; error.value = '';
	if (reset) { performance.mark('world-load'); start = performance.now(); first = true; }
	try {
		if (!textured) { renderer.texture(await props.world.textures()); textured = true; }
		center = focus();
		// Every message is applied, even from a superseded call: the renderer mirrors what the worker counts as sent.
		await props.world.world(props.mapDir, chunksNear([center], WINDOW), [center], reset, {
			section: (mesh) => { renderer?.add(mesh); invalidate(); },
			clear: () => renderer?.clear(),
			drop: (keys) => { for (const key of keys) renderer?.remove(key); invalidate(); },
		});
	} catch (e) {
		if (id === generation) error.value = e instanceof Error ? e.message : String(e);
	} finally {
		if (id === generation) loading.value = false;
	}
}

// Key edits round like the inspector inputs (step 0.1); yaw is kept in [-180, 180).
const round = (v: number) => Math.round(v * 10) / 10, wrap = (deg: number) => ((deg + 180) % 360 + 360) % 360 - 180;
const local = (e: MouseEvent) => { const r = root.value!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
type Edit = { key: Key; actor?: Actor; pose: Pose; point: number[]; normal: number[]; offset: number[]; selected?: boolean };
let drag: { x: number; y: number; moved: number; pan: boolean; edit?: Edit } | undefined;
function down(e: PointerEvent) {
	if ((e.target as HTMLElement).closest('.tools')) return;
	root.value?.focus(); root.value?.setPointerCapture(e.pointerId);
	drag = { x: e.clientX, y: e.clientY, moved: 0, pan: e.button === 2 || e.shiftKey };
	const [x, y] = local(e), hit = drag.pan || e.button ? undefined : keyAt(x, y);
	if (!hit) return;
	// Dragged in the horizontal plane at the key's height, or with Alt in the vertical plane facing the eye.
	const pose = viewPose(), { key } = hit, point = [key.x, key.y, key.z], normal = e.altKey ? [key.x - pose[0], 0, key.z - pose[2]] : [0, 1, 0];
	const { origin, dir } = screenRay(pose, x, y, width, height), at = rayPlane(origin, dir, point, normal);
	// Without a plane to slide on (eye right above the key with Alt), the drag only selects.
	drag.edit = { ...hit, pose, point, normal, offset: at ? point.map((v, i) => v - at[i]) : [] };
}
function move(e: PointerEvent) {
	if (!drag) return;
	const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
	drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
	if (drag.moved < 4) return;
	const edit = drag.edit;
	if (edit) {
		if (!edit.selected) { edit.selected = true; emit('select', { kind: 'key', key: edit.key, actor: edit.actor }); }
		if (!edit.offset.length) return;
		const [x, y] = local(e), { origin, dir } = screenRay(edit.pose, x, y, width, height), at = rayPlane(origin, dir, edit.point, edit.normal);
		if (!at) return;
		const p = at.map((v, i) => round(v + edit.offset[i]));
		if (edit.normal[1]) { edit.key.x = p[0]; edit.key.z = p[2]; } else edit.key.y = p[1];
		invalidate();
		return;
	}
	preview.value = false;
	if (drag.pan) { const a = yaw * Math.PI / 180, s = distance / 500; target = [target[0] + (Math.cos(a) * dx + Math.sin(a) * dy) * s, target[1] + dy * s, target[2] + (Math.sin(a) * dx - Math.cos(a) * dy) * s]; }
	else { yaw -= dx * .3; pitch = Math.max(-89, Math.min(89, pitch + dy * .3)); }
	invalidate();
}
function up(e: PointerEvent) {
	if (drag && drag.moved < 4 && e.button === 0) { const [x, y] = local(e); pick(x, y); }
	drag = undefined;
}
/** Double click on the terrain: a key on the selected track at the playhead, through the inspector's add-key path. */
async function addOnTerrain(e: MouseEvent) {
	const [x, y] = local(e);
	if ((e.target as HTMLElement).closest('.tools') || keyAt(x, y)) return;
	const pose = viewPose(), { origin, dir } = screenRay(pose, x, y, width, height);
	const hit = await props.world.ray(origin, dir, 500).catch(() => undefined);
	if (!hit) return;
	// Feet on the floor of the cell the ray came from, a little off a wall it hit; addKey lifts camera keys to eye height.
	const at = origin.map((v, i) => v + dir[i] * hit.t + hit.face[i] * .3), feet = hit.block[1] + hit.face[1];
	const s = props.selection, rotation = s.kind === 'key' ? [s.key.rx, s.key.ry] : [round(wrap(pose[3])), 0];
	emit('addKey', { point: [round(at[0]), feet + EYE_HEIGHT, round(at[2])], rotation });
}
const cameraKey = computed(() => props.selection.kind === 'key' && !props.selection.actor ? props.selection.key : undefined);
/** The selected camera key takes the eye pose of the view (orbit, fly or camera preview). */
function keyFromView() {
	const key = cameraKey.value, [x, y, z, yaw, pitch] = viewPose();
	if (key) Object.assign(key, { x: round(x), y: round(y), z: round(z), rx: round(wrap(yaw)), ry: round(pitch) });
}
function wheel(e: WheelEvent) { preview.value = false; distance = Math.max(2, Math.min(450, distance * Math.exp(e.deltaY * .001))); invalidate(); }
function fly(e: KeyboardEvent) {
	const k = e.code, a = yaw * Math.PI / 180, step = distance * .05;
	let dx = 0, dy = 0, dz = 0;
	if (k === 'KeyW') { dx = -Math.sin(a); dz = Math.cos(a); } else if (k === 'KeyS') { dx = Math.sin(a); dz = -Math.cos(a); }
	else if (k === 'KeyA') { dx = Math.cos(a); dz = Math.sin(a); } else if (k === 'KeyD') { dx = -Math.cos(a); dz = -Math.sin(a); }
	else if (k === 'KeyQ') dy = -1; else if (k === 'KeyE') dy = 1; else return;
	e.preventDefault(); e.stopPropagation(); preview.value = false;
	target = [target[0] + dx * step, target[1] + dy * step, target[2] + dz * step];
	invalidate();
}
function readTheme() {
	colors = {};
	const bg = getComputedStyle(root.value!).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
	renderer?.background(bg[0], bg[1], bg[2]);
	invalidate();
}

// Another cutscene: look at its paths (the window follows on the next frame).
watch(() => props.cutscene, () => { home(); invalidate(); });
watch([() => props.time, () => props.selection, preview, () => props.cutscene], invalidate, { deep: true });

onMounted(() => {
	performance.mark('world-gl');
	try { renderer = worldRenderer(canvas.value!); performance.measure('world gl init', 'world-gl'); } catch (e) { error.value = e instanceof Error ? e.message : String(e); return; }
	resize = new ResizeObserver(([entry]) => {
		width = entry.contentRect.width || 600; height = entry.contentRect.height || 300;
		ratio = Math.min(2, window.devicePixelRatio || 1);
		for (const c of [canvas.value!, overlay.value!]) { c.width = Math.max(1, Math.round(width * ratio)); c.height = Math.max(1, Math.round(height * ratio)); }
		invalidate();
	});
	resize.observe(root.value!);
	theme = new MutationObserver(readTheme);
	for (const el of [document.documentElement, document.body]) theme.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
	readTheme();
	home();
	void load(true);
});
onBeforeUnmount(() => {
	generation++; clearTimeout(follower); cancelAnimationFrame(frame);
	resize?.disconnect(); theme?.disconnect(); renderer?.dispose(); renderer = undefined;
});
</script>
<style scoped>
.world{position:relative;width:100%;height:100%;overflow:hidden;background:var(--bg-sunken);outline:none}.world:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}canvas{position:absolute;inset:0;width:100%;height:100%}.tools{position:absolute;top:8px;right:8px;display:flex;gap:4px}.notes{position:absolute;left:8px;bottom:8px;right:8px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none}.note{font-size:var(--fs-cap);color:var(--text-muted);background:var(--bg-panel);border:1px solid var(--border);border-radius:var(--r-chip);padding:2px 6px;max-width:100%}.note.error{color:var(--danger)}
</style>
