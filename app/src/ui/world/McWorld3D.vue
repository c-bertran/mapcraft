<template>
	<div ref="root" class="mc-world3d" tabindex="0" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="cancel" @wheel.prevent="wheel" @contextmenu.prevent @keydown="fly" @dblclick="dbl">
		<canvas ref="canvas" />
		<canvas ref="overlay" />
		<div class="tools">
			<slot name="tools" />
			<McTooltip :text="$t('components.world.refresh')"><McButton :size="24" icon="refresh" :loading="loading" :aria-label="$t('components.world.refresh')" @click="load(true)" /></McTooltip>
		</div>
		<div class="notes"><span v-if="error" class="note error">{{ $t('components.world.reliefError') }} : {{ error }}</span><span class="note">{{ $t('components.world.hint') }}<template v-if="$slots.notes"> · <slot name="notes" /></template></span></div>
	</div>
</template>
<script setup lang="ts">
// Rendering stays out of Vue reactivity: inputs mark the frame dirty, one requestAnimationFrame draws GL and overlay.
// Slots: tools (extra buttons before refresh), notes (more hints after the generic one).
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Pose } from '@/app/core/gen/cutscene';
import { chunksNear } from '@/app/core/world/scene';
import McButton from '../form/McButton.vue';
import McTooltip from '../McTooltip.vue';
import { cameraViewMatrix, projector, screenRay, type Projector } from './camera';
import type { WorldClient } from './client';
import { worldRenderer } from './gl';

type Handler = { move(x: number, y: number): void; end?(): void };
type Hit = Awaited<ReturnType<WorldClient['ray']>> | undefined;
const props = defineProps<{
	world: WorldClient; mapDir: string;
	/** [x, y, z] points framed when this array changes. */
	home: number[][];
	/** When set, the view looks from this eye pose instead of orbiting. */
	pose?: Pose;
	/** Overlay drawn each frame. */
	paint?: (ctx: CanvasRenderingContext2D, project: Projector, pose: Pose) => void;
	/** Left pointerdown before orbiting: a returned handler takes the drag. */
	grab?: (x: number, y: number, e: PointerEvent) => Handler | undefined;
	/** Pointer up without drag. */
	click?: (x: number, y: number) => void;
}>();
// navigate: the user moved the view (orbit, pan, zoom, fly), so the caller can drop its pose.
const emit = defineEmits<{ dblclick: [event: { x: number; y: number; hit: Hit }]; navigate: [] }>();
const root = ref<HTMLElement>(), canvas = ref<HTMLCanvasElement>(), overlay = ref<HTMLCanvasElement>();
const loading = ref(false), error = ref('');
// Terrain within WINDOW blocks of the point looked at; it follows once that point moves STEP blocks away.
const WINDOW = 160, STEP = 32;

let renderer: ReturnType<typeof worldRenderer> | undefined, frame = 0, width = 1, height = 1, ratio = 1;
let target = [0, 64, 0], yaw = -45, pitch = 30, distance = 80, generation = 0, first = false, textured = false;
let colors: Record<string, string> = {}, resize: ResizeObserver | undefined, theme: MutationObserver | undefined;
let center: number[] | undefined, follower: ReturnType<typeof setTimeout> | undefined, start = 0;
const invalidate = () => { frame ||= requestAnimationFrame(draw); };

function focus() { return props.pose ? [props.pose[0], props.pose[2]] : [target[0], target[2]]; }
function home() {
	const points = props.home;
	if (!points.length) return;
	const xs = points.map((p) => p[0]), zs = points.map((p) => p[2]);
	target = [(Math.min(...xs) + Math.max(...xs)) / 2, points.reduce((s, p) => s + p[1], 0) / points.length, (Math.min(...zs) + Math.max(...zs)) / 2];
	distance = Math.max(40, Math.min(WINDOW, Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)));
}
function viewPose(): Pose {
	if (props.pose) return props.pose;
	const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
	return [target[0] + Math.sin(y) * Math.cos(p) * distance, target[1] + Math.sin(p) * distance, target[2] - Math.cos(y) * Math.cos(p) * distance, yaw, pitch];
}
const project = () => projector(cameraViewMatrix(viewPose()), width, height);
/** Ray through a view pixel, from `pose` (default: the current view). */
const ray = (x: number, y: number, pose = viewPose()) => screenRay(pose, x, y, width, height);
const color = (token: string) => colors[token] ??= (root.value ? getComputedStyle(root.value).getPropertyValue(token.replace(/^var\((.+)\)$/, '$1')).trim() : '') || '#888';
defineExpose({ invalidate, viewPose, screenRay: ray, project, color });

function draw() {
	frame = 0;
	if (!renderer || !overlay.value || !root.value?.offsetParent) return; // hidden: drawn again when shown
	const pose = viewPose(), m = cameraViewMatrix(pose);
	renderer.draw(m);
	const ctx = overlay.value.getContext('2d')!;
	ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
	ctx.clearRect(0, 0, width, height);
	ctx.lineJoin = ctx.lineCap = 'round';
	props.paint?.(ctx, projector(m, width, height), pose);
	const [fx, fz] = focus();
	if (center && !follower && Math.hypot(fx - center[0], fz - center[1]) > STEP) follower = setTimeout(() => { follower = undefined; void load(false); }, 100);
	if (first && renderer.size()) { first = false; performance.measure('world first frame', 'world-load'); console.debug('[world] first frame', Math.round(performance.now() - start), 'ms'); }
}

async function load(reset: boolean) {
	const id = ++generation;
	if (!props.home.length || !renderer) return;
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

const local = (e: MouseEvent) => { const r = root.value!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
let drag: { x: number; y: number; moved: number; pan: boolean; handler?: Handler } | undefined;
function down(e: PointerEvent) {
	if ((e.target as HTMLElement).closest('.tools')) return;
	root.value?.focus(); root.value?.setPointerCapture(e.pointerId);
	drag = { x: e.clientX, y: e.clientY, moved: 0, pan: e.button === 2 || e.shiftKey };
	if (!drag.pan && !e.button) { const [x, y] = local(e); drag.handler = props.grab?.(x, y, e); }
}
function move(e: PointerEvent) {
	if (!drag) return;
	const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
	drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
	if (drag.moved < 4) return;
	if (drag.handler) { const [x, y] = local(e); drag.handler.move(x, y); return; }
	emit('navigate');
	if (drag.pan) { const a = yaw * Math.PI / 180, s = distance / 500; target = [target[0] + (Math.cos(a) * dx + Math.sin(a) * dy) * s, target[1] + dy * s, target[2] + (Math.sin(a) * dx - Math.cos(a) * dy) * s]; }
	else { yaw -= dx * .3; pitch = Math.max(-89, Math.min(89, pitch + dy * .3)); }
	invalidate();
}
function up(e: PointerEvent) {
	if (drag && drag.moved < 4 && e.button === 0) { const [x, y] = local(e); props.click?.(x, y); }
	drag?.handler?.end?.();
	drag = undefined;
}
function cancel() { drag?.handler?.end?.(); drag = undefined; }
async function dbl(e: MouseEvent) {
	if ((e.target as HTMLElement).closest('.tools')) return;
	const [x, y] = local(e), { origin, dir } = ray(x, y);
	emit('dblclick', { x, y, hit: await props.world.ray(origin, dir, 500).catch(() => undefined) });
}
function wheel(e: WheelEvent) { emit('navigate'); distance = Math.max(2, Math.min(450, distance * Math.exp(e.deltaY * .001))); invalidate(); }
function fly(e: KeyboardEvent) {
	const k = e.code, a = yaw * Math.PI / 180, step = distance * .05;
	let dx = 0, dy = 0, dz = 0;
	if (k === 'KeyW') { dx = -Math.sin(a); dz = Math.cos(a); } else if (k === 'KeyS') { dx = Math.sin(a); dz = -Math.cos(a); }
	else if (k === 'KeyA') { dx = Math.cos(a); dz = Math.sin(a); } else if (k === 'KeyD') { dx = -Math.cos(a); dz = -Math.sin(a); }
	else if (k === 'KeyQ') dy = -1; else if (k === 'KeyE') dy = 1; else return;
	e.preventDefault(); e.stopPropagation(); emit('navigate');
	target = [target[0] + dx * step, target[1] + dy * step, target[2] + dz * step];
	invalidate();
}
function readTheme() {
	colors = {};
	const bg = getComputedStyle(root.value!).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
	renderer?.background(bg[0], bg[1], bg[2]);
	invalidate();
}

// Other points to frame (the window follows on the next frame).
watch(() => props.home, () => { home(); invalidate(); });
watch(() => [props.pose, props.paint], invalidate);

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
.mc-world3d{position:relative;width:100%;height:100%;overflow:hidden;background:var(--bg-sunken);outline:none}.mc-world3d:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}canvas{position:absolute;inset:0;width:100%;height:100%}.tools{position:absolute;top:8px;right:8px;display:flex;gap:4px}.notes{position:absolute;left:8px;bottom:8px;right:8px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none}.note{font-size:var(--fs-cap);color:var(--text-muted);background:var(--bg-panel);border:1px solid var(--border);border-radius:var(--r-chip);padding:2px 6px;max-width:100%}.note.error{color:var(--danger)}
</style>
