<template>
	<div
		ref="root"
		class="mc-world3d"
		tabindex="0"
		@pointerdown="down"
		@pointermove="move"
		@pointerup="up"
		@pointercancel="cancel"
		@wheel.prevent="wheel"
		@contextmenu.prevent
		@dragstart.prevent
		@keydown="fly"
		@dblclick="dbl"
	>
		<canvas ref="canvas" />
		<canvas ref="overlay" />
		<div class="tools">
			<slot name="tools" />
			<McTooltip :text="$t('components.world.refresh')">
				<McButton :size="24" icon="refresh" :loading="loading" :aria-label="$t('components.world.refresh')" @click="load(true)" />
			</McTooltip>
		</div>
		<div class="notes">
			<span v-if="error" class="note error">{{ $t('components.world.reliefError') }} : {{ error }}</span>
			<span class="note">
				{{ $t('components.world.hint') }}
				<template v-if="$slots.notes"> · <slot name="notes" /></template>
			</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Pose } from '@/app/core/gen/cutscene';
import { chunksNear } from '@/app/core/world/scene';
import McButton from '../form/McButton.vue';
import McTooltip from '../McTooltip.vue';
import { cameraViewMatrix, projector, screenRay, type Projector } from './camera';
import type { WorldClient } from './client';
import { worldRenderer, type Figure } from './gl';
import './world.css';

type Handler = { move(x: number, y: number): void; end?(): void };
type Hit = Awaited<ReturnType<WorldClient['ray']>> | undefined;
const props = defineProps<{
	world: WorldClient;
	mapDir: string;
	home: number[][];
	pose?: Pose;
	paint?: (ctx: CanvasRenderingContext2D, project: Projector, pose: Pose) => void;
	grab?: (x: number, y: number, e: PointerEvent) => Handler | undefined;
	click?: (x: number, y: number) => void;
	// skinned players drawn in the world (NPCs), hidden by the blocks in front of them
	figures?: Figure[];
}>();
const emit = defineEmits<{ dblclick: [event: { x: number; y: number; hit: Hit }]; navigate: [] }>();

const root = ref<HTMLElement>();
const canvas = ref<HTMLCanvasElement>();
const overlay = ref<HTMLCanvasElement>();
const loading = ref(false);
const error = ref('');
const WINDOW = 160;
const STEP = 32;
const RAD = Math.PI / 180;

let renderer: ReturnType<typeof worldRenderer> | undefined;
let frame = 0;
let width = 1;
let height = 1;
let ratio = 1;
let target = [0, 64, 0];
let yaw = -45;
let pitch = 30;
let distance = 80;
let generation = 0;
let first = false;
let textured = false;
let colors: Record<string, string> = {};
let resize: ResizeObserver | undefined;
let theme: MutationObserver | undefined;
let center: number[] | undefined;
let follower: ReturnType<typeof setTimeout> | undefined;
let start = 0;
let drag: { x: number; y: number; moved: number; pan: boolean; handler?: Handler } | undefined;

const invalidate = () => {
	frame ||= requestAnimationFrame(draw);
};
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const onTools = (e: Event) => !!(e.target as HTMLElement).closest('.tools');

function focus() {
	return props.pose ? [props.pose[0], props.pose[2]] : [target[0], target[2]];
}

function home() {
	const points = props.home;
	if (!points.length) {
		return;
	}
	const xs = points.map((p) => p[0]);
	const zs = points.map((p) => p[2]);
	const spanX = Math.max(...xs) - Math.min(...xs);
	const spanZ = Math.max(...zs) - Math.min(...zs);
	target = [Math.min(...xs) + spanX / 2, points.reduce((s, p) => s + p[1], 0) / points.length, Math.min(...zs) + spanZ / 2];
	distance = Math.max(40, Math.min(WINDOW, spanX, spanZ));
}

function viewPose(): Pose {
	if (props.pose) {
		return props.pose;
	}
	const y = yaw * RAD;
	const p = pitch * RAD;
	return [
		target[0] + Math.sin(y) * Math.cos(p) * distance,
		target[1] + Math.sin(p) * distance,
		target[2] - Math.cos(y) * Math.cos(p) * distance,
		yaw,
		pitch,
	];
}

const project = () => projector(cameraViewMatrix(viewPose()), width, height);
const ray = (x: number, y: number, pose = viewPose()) => screenRay(pose, x, y, width, height);
const color = (token: string) =>
	(colors[token] ??=
		(root.value ? getComputedStyle(root.value).getPropertyValue(token.replace(/^var\((.+)\)$/, '$1')).trim() : '') || '#888');
defineExpose({ invalidate, viewPose, screenRay: ray, project, color });

function draw() {
	frame = 0;
	// hidden: drawn again when shown
	if (!renderer || !overlay.value || !root.value?.offsetParent) {
		return;
	}
	const pose = viewPose();
	const m = cameraViewMatrix(pose);
	renderer.draw(m);
	const ctx = overlay.value.getContext('2d')!;
	ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
	ctx.clearRect(0, 0, width, height);
	ctx.lineJoin = ctx.lineCap = 'round';
	props.paint?.(ctx, projector(m, width, height), pose);
	const [fx, fz] = focus();
	if (center && !follower && Math.hypot(fx - center[0], fz - center[1]) > STEP) {
		follower = setTimeout(() => {
			follower = undefined;
			void load(false);
		}, 100);
	}
	if (first && renderer.size()) {
		first = false;
		performance.measure('world first frame', 'world-load');
		console.debug('[world] first frame', Math.round(performance.now() - start), 'ms');
	}
}

async function load(reset: boolean) {
	const id = ++generation;
	if (!props.home.length || !renderer) {
		return;
	}
	loading.value = true;
	error.value = '';
	if (reset) {
		performance.mark('world-load');
		start = performance.now();
		first = true;
	}
	try {
		if (!textured) {
			renderer.texture(await props.world.textures());
			textured = true;
		}
		center = focus();
		await props.world.world(props.mapDir, chunksNear([center], WINDOW), [center], reset, {
			section: (mesh) => {
				renderer?.add(mesh);
				invalidate();
			},
			clear: () => renderer?.clear(),
			drop: (keys) => {
				for (const key of keys) {
					renderer?.remove(key);
				}
				invalidate();
			},
		});
	} catch (e) {
		if (id === generation) {
			error.value = message(e);
		}
	} finally {
		if (id === generation) {
			loading.value = false;
		}
	}
}

function local(e: MouseEvent) {
	const r = root.value!.getBoundingClientRect();
	return [e.clientX - r.left, e.clientY - r.top];
}

function down(e: PointerEvent) {
	if (onTools(e)) {
		return;
	}
	// no native drag or text selection: they cancel the pointer mid-orbit
	e.preventDefault();
	root.value?.focus();
	root.value?.setPointerCapture(e.pointerId);
	drag = { x: e.clientX, y: e.clientY, moved: 0, pan: e.button === 2 || e.shiftKey };
	if (!drag.pan && !e.button) {
		const [x, y] = local(e);
		drag.handler = props.grab?.(x, y, e);
	}
}

function move(e: PointerEvent) {
	if (!drag) {
		return;
	}
	const dx = e.clientX - drag.x;
	const dy = e.clientY - drag.y;
	drag.x = e.clientX;
	drag.y = e.clientY;
	drag.moved += Math.abs(dx) + Math.abs(dy);
	if (drag.moved < 4) {
		return;
	}
	if (drag.handler) {
		const [x, y] = local(e);
		drag.handler.move(x, y);
		return;
	}
	emit('navigate');
	if (drag.pan) {
		const a = yaw * RAD;
		const s = distance / 500;
		target = [target[0] + (Math.cos(a) * dx + Math.sin(a) * dy) * s, target[1] + dy * s, target[2] + (Math.sin(a) * dx - Math.cos(a) * dy) * s];
	} else {
		yaw -= dx * 0.3;
		pitch = Math.max(-89, Math.min(89, pitch + dy * 0.3));
	}
	invalidate();
}

function up(e: PointerEvent) {
	if (drag && drag.moved < 4 && e.button === 0) {
		const [x, y] = local(e);
		props.click?.(x, y);
	}
	cancel();
}

function cancel() {
	drag?.handler?.end?.();
	drag = undefined;
}

async function dbl(e: MouseEvent) {
	if (onTools(e)) {
		return;
	}
	const [x, y] = local(e);
	const { origin, dir } = ray(x, y);
	emit('dblclick', { x, y, hit: await props.world.ray(origin, dir, 500).catch(() => undefined) });
}

function wheel(e: WheelEvent) {
	emit('navigate');
	distance = Math.max(2, Math.min(450, distance * Math.exp(e.deltaY * 0.001)));
	invalidate();
}

function fly(e: KeyboardEvent) {
	const a = yaw * RAD;
	const dirs: Record<string, number[]> = {
		KeyW: [-Math.sin(a), 0, Math.cos(a)],
		KeyS: [Math.sin(a), 0, -Math.cos(a)],
		KeyA: [Math.cos(a), 0, Math.sin(a)],
		KeyD: [-Math.cos(a), 0, -Math.sin(a)],
		KeyQ: [0, -1, 0],
		KeyE: [0, 1, 0],
	};
	const d = dirs[e.code];
	if (!d) {
		return;
	}
	e.preventDefault();
	e.stopPropagation();
	emit('navigate');
	const step = distance * 0.05;
	target = target.map((n, i) => n + d[i] * step);
	invalidate();
}

function readTheme() {
	colors = {};
	const bg = getComputedStyle(root.value!).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
	renderer?.background(bg[0], bg[1], bg[2]);
	invalidate();
}

watch(
	() => props.home,
	() => {
		home();
		invalidate();
	},
);
watch(() => [props.pose, props.paint], invalidate);
watch(() => props.figures, (list) => {
	renderer?.figures(list ?? []);
	invalidate();
});

onMounted(() => {
	performance.mark('world-gl');
	try {
		renderer = worldRenderer(canvas.value!);
		renderer.figures(props.figures ?? []);
		performance.measure('world gl init', 'world-gl');
	} catch (e) {
		error.value = message(e);
		return;
	}
	resize = new ResizeObserver(([entry]) => {
		width = entry.contentRect.width || 600;
		height = entry.contentRect.height || 300;
		ratio = Math.min(2, window.devicePixelRatio || 1);
		for (const c of [canvas.value!, overlay.value!]) {
			c.width = Math.max(1, Math.round(width * ratio));
			c.height = Math.max(1, Math.round(height * ratio));
		}
		invalidate();
	});
	resize.observe(root.value!);
	theme = new MutationObserver(readTheme);
	for (const el of [document.documentElement, document.body]) {
		theme.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
	}
	readTheme();
	home();
	void load(true);
});

onBeforeUnmount(() => {
	generation++;
	clearTimeout(follower);
	cancelAnimationFrame(frame);
	resize?.disconnect();
	theme?.disconnect();
	renderer?.dispose();
	renderer = undefined;
});
</script>

<style scoped>
.mc-world3d {
	width: 100%;
	outline: none;
	user-select: none;
	touch-action: none;
}
.mc-world3d:focus-visible {
	outline: 2px solid var(--focus);
	outline-offset: -2px;
}
canvas {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
}
</style>
