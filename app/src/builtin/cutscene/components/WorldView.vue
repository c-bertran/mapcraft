<template>
	<div ref="root" class="world" tabindex="0" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up" @wheel.prevent="wheel" @contextmenu.prevent @keydown="fly">
		<canvas :key="canvasKey" ref="canvas" />
		<svg :viewBox="`0 0 ${size.w} ${size.h}`">
			<polyline v-for="(path, i) in paths" :key="i" :points="path" class="path" />
			<g v-for="(actor, i) in cutscene.actors" :key="actor.id" :style="{ '--c': actorColor(i) }">
				<polyline :points="actorPath(actor)" class="actor-path" />
				<template v-for="(key, j) in actor.keys" :key="j"><circle v-if="project(key)" :cx="project(key)!.x" :cy="project(key)!.y" :r="isKey(key) ? 7 : 5" class="actor-key" @pointerdown.stop @click.stop="$emit('select', { kind: 'key', key, actor })" /></template>
				<polygon v-if="actorBox(actor)" :points="actorBox(actor)" class="actor-box" @pointerdown.stop @click.stop="$emit('select', { kind: 'actor', actor })" />
			</g>
			<g v-for="(key, i) in cutscene.camera.keys" :key="i" @pointerdown.stop @click.stop="$emit('select', { kind: 'key', key })">
				<rect v-if="project(key)" :x="project(key)!.x - 5" :y="project(key)!.y - 5" width="10" height="10" class="key" :class="{ selected: isKey(key) }" />
			</g>
			<polyline v-if="frustum" :points="frustum" class="frustum" />
		</svg>
		<div class="tools">
			<McButton :size="24" icon="map" :label="$t('builtin.cutscene.seq.view2d')" @click="$emit('top')" />
			<McButton :size="24" icon="videocam" :variant="preview ? 'primary' : 'secondary'" :label="$t('builtin.cutscene.seq.cameraPreview')" :aria-pressed="preview" @click="preview = !preview" />
			<McTooltip :text="$t('builtin.cutscene.seq.refresh')"><McButton :size="24" icon="refresh" :loading="loading" :aria-label="$t('builtin.cutscene.seq.refresh')" @click="load" /></McTooltip>
		</div>
		<div class="notes"><span v-if="error" class="note error">{{ $t('builtin.cutscene.seq.reliefError') }} : {{ error }}</span><span v-else-if="area?.capped" class="note">{{ $t('builtin.cutscene.seq.reliefCapped') }}</span><span class="note">{{ $t('builtin.cutscene.seq.worldHint') }}</span></div>
	</div>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { exists, readFile } from '@tauri-apps/plugin-fs';
import { Structure, StructureRenderer } from 'deepslate';
import { McButton, McTooltip } from '@/app/ui';
import { frames, prepare, sample } from '@/app/core/gen/cutscene';
import type { Pose } from '@/app/core/gen/cutscene';
import { blocks, surface } from '@/app/core/world/region';
import type { Block } from '@/app/core/world/region';
import { mapStore } from '@/store/map';
import type { Actor, Cutscene, Key, Selection } from '../interface';
import { reliefArea } from '../relief';
import { actorColor } from '../timeline';
import { cameraViewMatrix, worldResources } from '../world3d';

const props = defineProps<{ cutscene: Cutscene; time: number; selection: Selection }>();
defineEmits<{ select: [selection: Selection]; top: [] }>();
const root = ref<HTMLElement>(), canvas = ref<HTMLCanvasElement>();
const canvasKey = ref(0);
const size = ref({ w: 600, h: 300 }), preview = ref(false), loading = ref(false), error = ref('');
const area = computed(() => reliefArea(props.cutscene));
const allFrames = computed(() => props.cutscene.camera.keys.length ? frames(props.cutscene) : []);
const pose = computed(() => allFrames.value[Math.min(allFrames.value.length - 1, Math.max(0, Math.round(props.time * 20)))]);
const target = ref([0, 64, 0]), yaw = ref(-45), pitch = ref(30), distance = ref(80);
let themeObserver: MutationObserver | undefined;
let origin = [0, 0, 0], renderer: StructureRenderer | undefined, gl: WebGLRenderingContext | null = null, observer: ResizeObserver | undefined, generation = 0, timer: ReturnType<typeof setTimeout> | undefined;
const viewPose = computed<Pose>(() => {
	if (preview.value && pose.value) return pose.value;
	const y = yaw.value * Math.PI / 180, p = pitch.value * Math.PI / 180;
	return [target.value[0] + Math.sin(y) * Math.cos(p) * distance.value, target.value[1] + Math.sin(p) * distance.value, target.value[2] - Math.cos(y) * Math.cos(p) * distance.value, yaw.value, pitch.value];
});
const matrix = computed(() => cameraViewMatrix(viewPose.value));
function project(p: { x: number; y: number; z: number }) {
	const m = matrix.value, x = m[0] * p.x + m[4] * p.y + m[8] * p.z + m[12], y = m[1] * p.x + m[5] * p.y + m[9] * p.z + m[13], z = m[2] * p.x + m[6] * p.y + m[10] * p.z + m[14];
	if (z >= -0.1 || z < -500) return undefined;
	const scale = size.value.h / (2 * Math.tan(35 * Math.PI / 180) * -z);
	return { x: size.value.w / 2 + x * scale, y: size.value.h / 2 - y * scale };
}
function line(points: { x: number; y: number; z: number }[]) { return points.map(project).filter((p): p is { x: number; y: number } => !!p).map(p => `${p.x},${p.y}`).join(' '); }
const paths = computed(() => {
	const cuts = new Set(props.cutscene.camera.keys.filter(k => k.cut).map(k => Math.round(k.t * 20))), shots: { x: number; y: number; z: number }[][] = [[]];
	allFrames.value.forEach((p, i) => { if (cuts.has(i) && i) shots.push([]); shots.at(-1)!.push({ x: p[0], y: p[1], z: p[2] }); });
	return shots.map(line);
});
function actorPath(actor: Actor) { if (actor.keys.length < 2) return ''; const ks = prepare(actor.keys), points = []; for (let i = Math.round(ks[0].t * 20); i <= Math.round(ks.at(-1)!.t * 20); i++) { const p = sample(ks, i / 20, false); points.push({ x: p[0], y: p[1], z: p[2] }); } return line(points); }
function actorBox(actor: Actor) { if (!actor.keys.length || props.time < (actor.from ?? 0) || props.time > (typeof actor.to === 'number' ? actor.to : Infinity)) return ''; const p = sample(prepare(actor.keys), props.time, false), x = p[0], y = p[1], z = p[2]; return line([{ x: x-.3, y, z }, { x: x+.3, y, z }, { x: x+.3, y: y+1.8, z }, { x: x-.3, y: y+1.8, z }, { x: x-.3, y, z }]); }
const frustum = computed(() => { if (!pose.value || preview.value) return ''; const [x,y,z,ry,rx] = pose.value, a = ry*Math.PI/180, b = rx*Math.PI/180, dx = -Math.sin(a)*Math.cos(b), dy = -Math.sin(b), dz = Math.cos(a)*Math.cos(b), right = [Math.cos(a), Math.sin(a)]; return line([{x,y,z},{x:x+dx*3+right[0],y:y+dy*3+0.7,z:z+dz*3+right[1]},{x:x+dx*3-right[0],y:y+dy*3+0.7,z:z+dz*3-right[1]},{x,y,z}]); });
const isKey = (key: Key) => props.selection.kind === 'key' && props.selection.key === key;
function draw() { if (!gl || !canvas.value || !renderer) return; const ratio = window.devicePixelRatio || 1; canvas.value.width = Math.max(1, Math.round(size.value.w * ratio)); canvas.value.height = Math.max(1, Math.round(size.value.h * ratio)); renderer.setViewport(0, 0, canvas.value.width, canvas.value.height); const color = getComputedStyle(root.value!).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0]; gl.clearColor(color[0]/255, color[1]/255, color[2]/255, color[3] ?? 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const p = viewPose.value; renderer.drawStructure(cameraViewMatrix([p[0]-origin[0],p[1]-origin[1],p[2]-origin[2],p[3],p[4]])); }
async function load() {
	const a = area.value, id = ++generation; if (!a) return; loading.value = true; error.value = '';
	try {
		const dir = mapStore().getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, ''), parts: { bytes: Uint8Array; bounds: { x0: number; z0: number; x1: number; z1: number } }[] = [];
		for (let rz = Math.floor(a.z0/512); rz <= Math.floor(a.z1/512); rz++) for (let rx = Math.floor(a.x0/512); rx <= Math.floor(a.x1/512); rx++) {
			const name = `r.${rx}.${rz}.mca`, modern = `${dir}/dimensions/minecraft/overworld/region/${name}`, legacy = `${dir}/region/${name}`, path = await exists(modern) ? modern : legacy;
			if (await exists(path)) parts.push({ bytes: await readFile(path), bounds: { x0: Math.max(a.x0,rx*512), z0: Math.max(a.z0,rz*512), x1: Math.min(a.x1,rx*512+511), z1: Math.min(a.z1,rz*512+511) } });
		}
		let low = Infinity; for (const part of parts) { const tops = surface(part.bytes,part.bounds).top; for (const y of tops) if (y !== -32768) low = Math.min(low,y); }
		const keys = [...props.cutscene.camera.keys,...props.cutscene.actors.flatMap(actor => actor.keys)], highest = Math.ceil(Math.max(...keys.map(k => k.y))), y0 = Math.floor((Number.isFinite(low) ? low : highest) - 8), y1 = Math.max(y0,highest+16), all: Block[] = [];
		for (const part of parts) for (const block of blocks(part.bytes,part.bounds,{ y0,y1 })) all.push(block);
		const resources = await worldResources(all); if (id !== generation || !gl) return;
		// A renderer owns WebGL buffers and textures but has no dispose API. Replacing
		// its canvas releases the old context and all of its resources together.
		if (renderer) {
			renderer = undefined; gl.getExtension('WEBGL_lose_context')?.loseContext(); gl = null;
			canvasKey.value++; await nextTick();
			gl = canvas.value?.getContext('webgl') ?? null;
			if (id !== generation) return;
			if (!gl) throw new Error('WebGL unavailable');
		}
		const structure = new Structure([a.x1-a.x0+1,y1-y0+1,a.z1-a.z0+1]); for (const b of all) structure.addBlock([b.x-a.x0,b.y-y0,b.z-a.z0],b.id,b.properties);
		origin = [a.x0,y0,a.z0]; renderer = new StructureRenderer(gl,structure,resources); draw();
	} catch (e) { if (id === generation) error.value = String(e); } finally { if (id === generation) loading.value = false; }
}
let drag: { x: number; y: number; pan: boolean } | undefined;
function down(e: PointerEvent) { if ((e.target as HTMLElement).closest('.tools')) return; root.value?.focus(); root.value?.setPointerCapture(e.pointerId); drag = { x:e.clientX,y:e.clientY,pan:e.button === 2 || e.shiftKey }; }
function move(e: PointerEvent) { if (!drag) return; const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY; preview.value=false; if (drag.pan) { const a=yaw.value*Math.PI/180, s=distance.value/500; target.value=[target.value[0]+(Math.cos(a)*dx+Math.sin(a)*dy)*s,target.value[1]+dy*s,target.value[2]+(Math.sin(a)*dx-Math.cos(a)*dy)*s]; } else { yaw.value-=dx*.3; pitch.value=Math.max(-89,Math.min(89,pitch.value+dy*.3)); } }
function up() { drag=undefined; }
function wheel(e: WheelEvent) { preview.value=false; distance.value=Math.max(2,Math.min(450,distance.value*Math.exp(e.deltaY*.001))); }
function fly(e: KeyboardEvent) { const k=e.code, a=yaw.value*Math.PI/180, step=distance.value*.05; let dx=0,dy=0,dz=0; if (k==='KeyW') { dx=-Math.sin(a); dz=Math.cos(a); } else if (k==='KeyS') { dx=Math.sin(a); dz=-Math.cos(a); } else if (k==='KeyA') { dx=Math.cos(a); dz=Math.sin(a); } else if (k==='KeyD') { dx=-Math.cos(a); dz=-Math.sin(a); } else if (k==='KeyQ') dy=-1; else if (k==='KeyE') dy=1; else return; e.preventDefault(); e.stopPropagation(); preview.value=false; target.value=[target.value[0]+dx*step,target.value[1]+dy*step,target.value[2]+dz*step]; }
watch([viewPose,size],draw,{ deep:true });
watch(() => JSON.stringify([area.value, props.cutscene.camera.keys.map(k => k.y), props.cutscene.actors.map(a => a.keys.map(k => k.y))]), () => { clearTimeout(timer); generation++; if (area.value) { const a=area.value; const keys=[...props.cutscene.camera.keys,...props.cutscene.actors.flatMap(actor => actor.keys)]; target.value=[(a.x0+a.x1)/2,keys.reduce((s,k)=>s+k.y,0)/keys.length,(a.z0+a.z1)/2]; distance.value=Math.max(40,Math.min(400,Math.max(a.x1-a.x0,a.z1-a.z0))); timer=setTimeout(() => void load(),250); } }, { immediate:true });
onMounted(() => { gl=canvas.value?.getContext('webgl') ?? null; if (!gl) error.value='WebGL unavailable'; observer=new ResizeObserver(([entry]) => { size.value={w:entry.contentRect.width || 600,h:entry.contentRect.height || 300}; }); if (root.value) observer.observe(root.value); themeObserver = new MutationObserver(draw); themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] }); themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] }); });
onBeforeUnmount(() => { generation++; clearTimeout(timer); observer?.disconnect(); themeObserver?.disconnect(); gl?.getExtension('WEBGL_lose_context')?.loseContext(); renderer=undefined; gl=null; });
</script>
<style scoped>
.world{position:relative;width:100%;height:100%;overflow:hidden;background:var(--bg-sunken);outline:none}.world:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}canvas,svg{position:absolute;inset:0;width:100%;height:100%}svg{pointer-events:none;overflow:hidden}svg g{pointer-events:auto}.path,.actor-path,.frustum,.actor-box{fill:none;stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.path{stroke:var(--kind-cut)}.actor-path,.actor-box{stroke:var(--c)}.actor-path{stroke-dasharray:4 3}.actor-key{fill:var(--c);stroke:var(--bg-panel);stroke-width:2;cursor:pointer}.actor-box{cursor:pointer;fill:var(--c);fill-opacity:.25}.key{fill:var(--kind-cut);stroke:var(--bg-panel);stroke-width:2;cursor:pointer}.key.selected{stroke:var(--focus);stroke-width:3}.frustum{stroke:var(--danger)}.tools{position:absolute;top:8px;right:8px;display:flex;gap:4px}.notes{position:absolute;left:8px;bottom:8px;right:8px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;pointer-events:none}.note{font-size:var(--fs-cap);color:var(--text-muted);background:var(--bg-panel);border:1px solid var(--border);border-radius:var(--r-chip);padding:2px 6px;max-width:100%}.note.error{color:var(--danger)}
</style>
