<template>
<div class="cs-root">
	<Toolbar
		v-if="current" :cutscene="current" :playing="playing" :zoom="zoom" :time="time" :duration="duration"
		@play="playing = !playing" @first="time = 0" @zoom="zoom = $event" @copy="copyPlay" @undo="step(true)" @redo="step(false)" @add-key="addKey()" @options="selection = { kind: 'options' }" @rigs="rigsOpen = true"
	/>
	<McSplitter direction="horizontal" auto-save-id="cutscene.h" class="cs-work">
		<McSplitterPanel :default-size="15" :min-size="10">
			<CutsceneList :items="data?.cutscenes ?? []" :selected="current?.id" :create-request="createRequest" @select="select" @create="create" @delete="remove" />
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="63" :min-size="30">
			<McSplitter v-if="current" direction="vertical" auto-save-id="cutscene.v" class="cs-center">
				<McSplitterPanel :default-size="62" :min-size="15">
					<TopView :cutscene="current" :rigs="data?.rigs ?? []" :time="time" :selection="selection" @select="selection = $event" @add-key="addKey" />
				</McSplitterPanel>
				<McSplitterHandle />
				<McSplitterPanel :default-size="38" :min-size="15">
					<Timeline
						:cutscene="current" :time="time" :zoom="zoom" :selection="selection"
						@time="time = $event" @zoom="zoom = $event" @select="selection = $event" @add-actor="addActor" @add-state="addState" @add-face-key="addFaceKey" @add-bone="addBone" @add-event="addEvent" @add-dialogue="addDialogue" @add-sound="addSound"
					/>
				</McSplitterPanel>
			</McSplitter>
			<McEmpty v-else icon="videocam" :title="$t('builtin.cutscene.seq.list')">{{ $t('builtin.cutscene.seq.noneSelected') }}</McEmpty>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="22" :min-size="15">
			<Inspector
				v-if="current" :cutscene="current" :selection="selection" :armed="armed" :rigs="data?.rigs ?? []"
				@add-key="addKey()" @delete="deleteSelection" @open="openFile" @arm="armed = !armed" @copy="copy"
			/>
		</McSplitterPanel>
	</McSplitter>
	<RigDialog v-if="data" v-model:open="rigsOpen" :data="data" />
</div>
</template>
<script setup lang="ts">
import { computed, onBeforeMount, onUnmounted, provide, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { McEmpty, McSplitter, McSplitterPanel, McSplitterHandle, useToast } from '@/app/ui';
import { mapStore } from '@/store/map';
import { userStore } from '@/store/user';
import { loadMapData, queueRequest, saveMapData } from '@/app/mapData';
import { openFunction } from '@/app/editor';
import { onShellCommand } from '@/app/shellWatch';
import { onRestore, undo, redo } from '@/app/history';
import { EYE_HEIGHT, type MapData } from '@/app/core/mapFile';
import type { ipcCommand } from '@/types';
import shell, { applyPointEdit, receivePoint } from './shell';
import { SOUNDS, type Actor, type Cutscene, type Event, type Key, type Selection } from './interface';
import { snapToTick } from './timeline';
import CutsceneList from './components/CutsceneList.vue';
import Toolbar from './components/Toolbar.vue';
import TopView from './components/TopView.vue';
import Timeline from './components/Timeline.vue';
import Inspector from './components/Inspector.vue';
import RigDialog from './components/RigDialog.vue';

const { t } = useI18n();
const toast = useToast();
const route = useRoute(), router = useRouter(), store = mapStore();
const data = ref<MapData>(), current = ref<Cutscene>();
provide(SOUNDS, computed(() => data.value?.sounds));
const selection = ref<Selection>({ kind: 'options' });
const createRequest = ref(0), rigsOpen = ref(false);
const time = ref(0), zoom = ref(70), playing = ref(false), armed = ref(false);
const duration = computed(() => Math.max(0, ...(current.value?.camera.keys.map(k => k.t) ?? [0])));
let mapDir = '', timer: ReturnType<typeof setTimeout> | undefined, playback: ReturnType<typeof setInterval> | undefined;
let offShell = () => {}, offRestore = () => {}, loading = false;
let saves = Promise.resolve();
function persist() {
 if (!data.value || !mapDir) return saves;
 const snapshot = JSON.parse(JSON.stringify(data.value)) as MapData;
 saves = saves.catch(() => {}).then(() => saveMapData(mapDir, snapshot)).catch(e => { console.error(e); toast.error(t('builtin.cutscene.seq.saveFail')); });
 return saves;
}
watch(data, () => { if (!loading) { clearTimeout(timer); timer = setTimeout(persist, 600); } }, { deep: true, flush: 'sync' });
function select(id: number) { current.value = data.value?.cutscenes.find(c => c.id === id); selection.value = { kind: 'options' }; time.value = 0; playing.value = false; }
function create(name: string) {
 if (!data.value || !name.trim()) return;
 const id = Math.max(0, ...data.value.cutscenes.map(c => c.id)) + 1;
 data.value.cutscenes.push({ id, name: name.trim(), description: '', end: { mode: 'origin' }, camera: { smooth: false, keys: [] }, actors: [], events: [], start: {}, during: {}, end_hook: {} }); select(id);
}
function remove(id: number) { if (!data.value) return; data.value.cutscenes = data.value.cutscenes.filter(c => c.id !== id); if (current.value?.id === id) current.value = undefined; }
function addActor() { if (!current.value) return; const actor: Actor = { id: Math.max(0, ...current.value.actors.map(a => a.id)) + 1, name: t('builtin.cutscene.seq.actor'), entity: 'minecraft:armor_stand', data: '', ai: false, silent: true, invulnerable: true, gravity: true, keys: [] }; current.value.actors.push(actor); selection.value = { kind: 'actor', actor: current.value.actors.at(-1)! }; }
function addState(actor: Actor) { const list = actor.states ??= []; const state = { t: snapToTick(time.value), data: '{}' }; list.push(state); list.sort((a, b) => a.t - b.t); selection.value = { kind: 'state', state, actor }; }
function addBone(actor: Actor) { const part = data.value?.rigs?.find(r => r.id === actor.rig)?.parts[0]?.id; if (!part) return; const list = actor.bones ??= []; const bone = { t: snapToTick(time.value), part, rx: 0, ry: 0, rz: 0, transition: 'linear' as const }; list.push(bone); list.sort((a, b) => a.t - b.t); selection.value = { kind: 'bone', bone, actor }; }
function addFaceKey(actor: Actor) { const face = actor.face ??= { keys: [], blink: 0 }; const key = { t: snapToTick(time.value), ...(actor.rig !== undefined ? { part: data.value?.rigs?.find(r => r.id === actor.rig)?.parts.find(p => p.item !== undefined)?.id } : {}), model: face.lips?.open ?? face.eyes?.open ?? 'mymap:face/open' }; face.keys.push(key); face.keys.sort((a, b) => a.t - b.t); selection.value = { kind: 'faceKey', key, actor }; }
function addEvent(span = false) { if (!current.value) return; const event: Event = { id: Math.max(0, ...current.value.events.map(e => e.id)) + 1, name: t('builtin.cutscene.seq.event'), t: snapToTick(time.value), ...(span ? { to: 'end' as const } : {}) }; current.value.events.push(event); selection.value = { kind: 'event', event: current.value.events.at(-1)! }; }
function addDialogue() { if (!current.value) return; const list = current.value.dialogue ??= []; list.push({ id: Math.max(0, ...list.map(d => d.id)) + 1, t: snapToTick(time.value), text: t('builtin.cutscene.seq.dialogueText'), duration: 3, display: 'subtitle' }); selection.value = { kind: 'dialogue', dialogue: list.at(-1)! }; }
function addSound() { if (!current.value) return; const list = current.value.sounds ??= []; list.push({ id: Math.max(0, ...list.map(s => s.id)) + 1, t: snapToTick(time.value), sound: 'minecraft:entity.villager.ambient', source: 'master', volume: 1, pitch: 1, at: 'camera' }); selection.value = { kind: 'sound', sound: list.at(-1)! }; }
function addKey(position?: { point: number[], rotation: number[] }) {
 if (!current.value) return;
 const sel = selection.value;
 const actor = sel.kind === 'actor' ? sel.actor : sel.kind === 'key' ? sel.actor : undefined;
 const keys = actor ? actor.keys : current.value.camera.keys;
 const previous = keys.at(-1);
 const key: Key = { t: snapToTick(time.value), x: position?.point[0] ?? previous?.x ?? 0, y: position ? Number((position.point[1] - (actor ? EYE_HEIGHT : 0)).toFixed(4)) : previous?.y ?? 0, z: position?.point[2] ?? previous?.z ?? 0, rx: position?.rotation[0] ?? previous?.rx ?? 0, ry: position?.rotation[1] ?? previous?.ry ?? 0, transition: 'linear' };
 if (actor) actor.keys.push(key); else current.value.camera.keys.push({ ...key, cut: false });
 keys.sort((a, b) => a.t - b.t);
 selection.value = { kind: 'key', key: keys.find(k => k.t === key.t && k.x === key.x)!, actor };
}
function deleteSelection() {
 if (!current.value) return; const sel = selection.value;
 if (sel.kind === 'key') { const keys = sel.actor?.keys ?? current.value.camera.keys; const i = keys.indexOf(sel.key as never); if (i >= 0) keys.splice(i, 1); }
 if (sel.kind === 'actor') { current.value.actors = current.value.actors.filter(a => a !== sel.actor); for (const d of current.value.dialogue ?? []) if (d.actor === sel.actor.id) delete d.actor; }
 if (sel.kind === 'faceKey' && sel.actor.face) sel.actor.face.keys = sel.actor.face.keys.filter(k => k !== sel.key);
 if (sel.kind === 'bone') { sel.actor.bones = sel.actor.bones?.filter(b => b !== sel.bone); if (!sel.actor.bones?.length) delete sel.actor.bones; }
 if (sel.kind === 'state') { sel.actor.states = sel.actor.states?.filter(s => s !== sel.state); if (!sel.actor.states?.length) delete sel.actor.states; }
 if (sel.kind === 'event') current.value.events = current.value.events.filter(e => e !== sel.event);
 if (sel.kind === 'dialogue') current.value.dialogue = current.value.dialogue?.filter(d => d !== sel.dialogue);
 if (sel.kind === 'sound') current.value.sounds = current.value.sounds?.filter(s => s !== sel.sound);
 selection.value = { kind: 'options' };
}
async function copy(text: string) { try { await writeText(text); toast.info(t('builtin.cutscene.seq.copied')); } catch (e) { toast.error(String(e)); } }
// Save (flush the debounce), queue the one-shot request for the next load, and keep the clipboard as a fallback.
async function copyPlay(fromPlayhead = false) {
 const c = current.value; if (!c) return;
 const tick = fromPlayhead ? Math.round(time.value * 20) : 0;
 clearTimeout(timer); queueRequest(c.id, tick, userStore().minecraftUsername ?? undefined); await persist();
 try { await writeText(tick > 0 ? `function mapcraft:cutscene/play_from {id:${c.id},t:${tick}}` : `function mapcraft:cutscene/play {id:${c.id}}`); toast.info(t('builtin.cutscene.seq.reloadToPlay')); } catch (e) { toast.error(String(e)); }
}
async function openFile(path: string) { if (!current.value) return; await persist(); try { await openFunction(`${mapDir}/datapacks/mapcraft-data/data/mapcraft-data/function/cutscene/${current.value.id}/${path}.mcfunction`); } catch (e) { toast.error(String(e)); } }
function keyboard(e: KeyboardEvent) {
 if (e.key === 'Escape') { armed.value = false; return; }
 if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
 if ((e.ctrlKey || e.metaKey) && !e.altKey && ['z', 'y'].includes(e.key.toLowerCase())) { e.preventDefault(); void step(e.key.toLowerCase() === 'z' && !e.shiftKey); return; }
 if (e.code === 'Space') { e.preventDefault(); playing.value = !playing.value; }
 else if (e.key.toLowerCase() === 'k') addKey();
 else if (e.key === 'Delete') deleteSelection();
}
function shellCommand(command: ipcCommand) {
 if (command.ret.command !== shell.name || !command.ret.data) return;
 if (command.ret.data.type === 'create') { createRequest.value++; return; }
 if (command.ret.data.type === 'open') { void router.replace({ query: { id: String(command.ret.data.id) } }); return; }
 if (command.ret.data.type === 'delete-point' || command.ret.data.type === 'move-point') {
  const { id, index, tick, coordinates } = command.ret.data, scene = data.value?.cutscenes.find(c => c.id === id);
  if (!scene || !applyPointEdit(scene, { type: command.ret.data.type, id, index, tick }, coordinates)) { toast.error(t('builtin.cutscene.seq.pointStale')); return; }
  selection.value = { kind: 'options' };
  void persist();
  return;
 }
 if (command.ret.data.type === 'add-point' && current.value) {
  selection.value = receivePoint(current.value, selection.value, time.value, command.ret.data.coordinates, armed.value);
  armed.value = false;
  void persist();
 }
}
// Flush the debounced save first so the latest edit is its own history step.
async function step(back: boolean) { clearTimeout(timer); await persist(); try { await (back ? undo : redo)(); } catch (e) { console.error(e); toast.error(String(e)); } }
// Keeps the open cutscene and the playhead across a reload; a cutscene that no longer exists is dropped.
async function load() { const id = current.value?.id ?? (route.query.id ? Number(route.query.id) : undefined), t0 = time.value; loading = true; try { data.value = await loadMapData(mapDir); current.value = undefined; if (id !== undefined) { select(id); time.value = Math.min(t0, duration.value); } } catch (e) { console.error(e); toast.error(String(e)); } finally { loading = false; } }
watch(selection, () => { armed.value = false; });
watch(() => route.query.id, id => { if (id) select(Number(id)); });
onBeforeMount(() => { mapDir = store.getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, ''); void load(); offShell = onShellCommand(shellCommand); offRestore = onRestore(() => { void load(); }); window.addEventListener('keydown', keyboard); playback = setInterval(() => { if (playing.value) { time.value = Math.min(duration.value, time.value + 0.05); if (time.value >= duration.value) playing.value = false; } }, 50); });
onUnmounted(() => { clearTimeout(timer); clearInterval(playback); offShell(); offRestore(); window.removeEventListener('keydown', keyboard); void persist(); });
</script>
<style scoped>
.cs-root { height:100%; min-height:0; display:flex; flex-direction:column; } .cs-work { flex:1; min-height:0; } .cs-center { height:100%; min-height:0; }
</style>






