<template>
	<div class="ed-root column no-wrap">
		<Toolbar
			v-if="current"
			:cutscene="current"
			:playing="playing"
			:zoom="zoom"
			:time="time"
			:duration="duration"
			@play="playing = !playing"
			@first="time = 0"
			@zoom="zoom = $event"
			@copy="copyPlay"
			@undo="step(true)"
			@redo="step(false)"
			@add-key="addKey()"
			@options="selection = { kind: 'options' }"
			@rigs="rigsOpen = true"
		/>
		<McSplitter direction="horizontal" auto-save-id="cutscene.h" class="grow">
			<McSplitterPanel :default-size="15" :min-size="10">
				<CutsceneList
					:items="data?.cutscenes ?? []"
					:selected="current?.id"
					:create-request="createRequest"
					@select="select"
					@create="create"
					@delete="remove"
				/>
			</McSplitterPanel>
			<McSplitterHandle />
			<McSplitterPanel :default-size="63" :min-size="30">
				<McSplitter v-if="current" direction="vertical" auto-save-id="cutscene.v" class="full-height">
					<McSplitterPanel :default-size="62" :min-size="15">
						<TopView
							:cutscene="current"
							:rigs="data?.rigs ?? []"
							:time="time"
							:selection="selection"
							@select="selection = $event"
							@add-key="addKey"
						/>
					</McSplitterPanel>
					<McSplitterHandle />
					<McSplitterPanel :default-size="38" :min-size="15">
						<Timeline
							:cutscene="current"
							:time="time"
							:zoom="zoom"
							:selection="selection"
							@time="time = $event"
							@zoom="zoom = $event"
							@select="selection = $event"
							@add-actor="addActor"
							@add-state="addState"
							@add-face-key="addFaceKey"
							@add-bone="addBone"
							@add-event="addEvent"
							@add-dialogue="addDialogue"
							@add-sound="addSound"
						/>
					</McSplitterPanel>
				</McSplitter>
				<McEmpty v-else icon="videocam" :title="s('list')">{{ s('noneSelected') }}</McEmpty>
			</McSplitterPanel>
			<McSplitterHandle />
			<McSplitterPanel :default-size="22" :min-size="15">
				<Inspector
					v-if="current"
					:cutscene="current"
					:selection="selection"
					:armed="armed"
					:rigs="data?.rigs ?? []"
					:npcs="data?.npcs ?? []"
					@add-key="addKey()"
					@delete="deleteSelection"
					@open="openFile"
					@arm="armed = !armed"
					@copy="copyText"
				/>
			</McSplitterPanel>
		</McSplitter>
		<RigDialog v-if="data" v-model:open="rigsOpen" :data="data" />
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onUnmounted, provide, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { McEmpty, McSplitter, McSplitterPanel, McSplitterHandle, useToast } from '@/app/ui';
import { userStore } from '@/store/user';
import { loadMapData, queueRequest, saveMapData } from '@/app/mapData';
import { openFunction } from '@/app/editor';
import { onShellCommand } from '@/app/shellWatch';
import { onRestore, undo, redo } from '@/app/history';
import { currentMapDir } from '@/app/useMapEditor';
import { EYE_HEIGHT, type MapData } from '@/app/core/mapFile';
import type { ipcCommand } from '@/types';
import shell, { applyPointEdit, receivePoint } from './shell';
import { SOUNDS, useSeq, type Actor, type Cutscene, type Key, type Position, type Selection } from './interface';
import { freeTime, snapToTick } from './timeline';
import CutsceneList from './components/CutsceneList.vue';
import Inspector from './components/Inspector.vue';
import RigDialog from './components/RigDialog.vue';
import Timeline from './components/Timeline.vue';
import Toolbar from './components/Toolbar.vue';
import TopView from './components/TopView.vue';

const s = useSeq();
const toast = useToast();
const route = useRoute();
const router = useRouter();
const mapDir = currentMapDir();
const data = ref<MapData>();
const current = ref<Cutscene>();
const selection = ref<Selection>({ kind: 'options' });
const createRequest = ref(0);
const rigsOpen = ref(false);
const time = ref(0);
const zoom = ref(70);
const playing = ref(false);
const armed = ref(false);
const duration = computed(() => Math.max(0, ...current.value?.camera.keys.map((k) => k.t) ?? [0]));
provide(SOUNDS, computed(() => data.value?.sounds));

let timer: ReturnType<typeof setTimeout> | undefined;
let playback: ReturnType<typeof setInterval> | undefined;
let offShell = () => {};
let offRestore = () => {};
let loading = false;
let saves = Promise.resolve();

const fail = (e: unknown) => {
	console.error(e);
	toast.error(String(e));
};

function persist() {
	if (!data.value) return saves;
	const snapshot = JSON.parse(JSON.stringify(data.value)) as MapData;
	saves = saves
		.catch(() => {})
		.then(() => saveMapData(mapDir, snapshot))
		.catch((e) => {
			console.error(e);
			toast.error(s('saveFail'));
		});
	return saves;
}

watch(data, () => {
	if (loading) return;
	clearTimeout(timer);
	timer = setTimeout(persist, 600);
}, { deep: true, flush: 'sync' });

const nextId = (list: { id: number }[]) => Math.max(0, ...list.map((x) => x.id)) + 1;
const here = () => snapToTick(time.value);
const addSorted = <T extends { t: number }>(list: T[], item: T) => {
	list.push(item);
	list.sort((a, b) => a.t - b.t);
	return item;
};
const rigOf = (actor: Actor) => data.value?.rigs?.find((r) => r.id === actor.rig);

function select(id: number) {
	current.value = data.value?.cutscenes.find((c) => c.id === id);
	selection.value = { kind: 'options' };
	time.value = 0;
	playing.value = false;
}

function create(name: string) {
	if (!data.value || !name.trim()) return;
	const id = nextId(data.value.cutscenes);
	data.value.cutscenes.push({ id, name: name.trim(), description: '', end: { mode: 'origin' }, camera: { smooth: false, keys: [] }, actors: [], events: [], start: {}, during: {}, end_hook: {} });
	select(id);
}

function remove(id: number) {
	if (!data.value) return;
	data.value.cutscenes = data.value.cutscenes.filter((c) => c.id !== id);
	if (current.value?.id === id) current.value = undefined;
}

function addActor() {
	const { actors } = current.value!;
	actors.push({ id: nextId(actors), name: s('actor'), entity: 'minecraft:armor_stand', data: '', ai: false, silent: true, invulnerable: true, gravity: true, keys: [] });
	selection.value = { kind: 'actor', actor: actors.at(-1)! };
}

function addState(actor: Actor) {
	const state = addSorted(actor.states ??= [], { t: here(), data: '{}' });
	selection.value = { kind: 'state', state, actor };
}

function addBone(actor: Actor) {
	const part = rigOf(actor)?.parts[0]?.id;
	if (!part) return;
	const bone = addSorted(actor.bones ??= [], { t: here(), part, rx: 0, ry: 0, rz: 0, transition: 'linear' as const });
	selection.value = { kind: 'bone', bone, actor };
}

function addFaceKey(actor: Actor) {
	const face = actor.face ??= { keys: [], blink: 0 };
	const part = actor.rig === undefined ? {} : { part: rigOf(actor)?.parts.find((p) => p.item !== undefined)?.id };
	const key = addSorted(face.keys, { t: here(), ...part, model: face.lips?.open ?? face.eyes?.open ?? 'mymap:face/open' });
	selection.value = { kind: 'faceKey', key, actor };
}

function addEvent(span = false) {
	const { events } = current.value!;
	events.push({ id: nextId(events), name: s('event'), t: here(), ...span ? { to: 'end' as const } : {} });
	selection.value = { kind: 'event', event: events.at(-1)! };
}

function addDialogue() {
	const list = current.value!.dialogue ??= [];
	list.push({ id: nextId(list), t: here(), text: s('dialogueText'), duration: 3, display: 'subtitle' });
	selection.value = { kind: 'dialogue', dialogue: list.at(-1)! };
}

function addSound() {
	const list = current.value!.sounds ??= [];
	list.push({ id: nextId(list), t: here(), sound: 'minecraft:entity.villager.ambient', source: 'master', volume: 1, pitch: 1, at: 'camera' });
	selection.value = { kind: 'sound', sound: list.at(-1)! };
}

function addKey(position?: Position) {
	const scene = current.value;
	if (!scene) return;
	const sel = selection.value;
	const actor = sel.kind === 'actor' || sel.kind === 'key' ? sel.actor : undefined;
	const keys = actor ? actor.keys : scene.camera.keys;
	const previous = keys.at(-1);
	const key: Key = {
		t: freeTime(keys, time.value),
		x: position?.point[0] ?? previous?.x ?? 0,
		y: position ? Number((position.point[1] - (actor ? EYE_HEIGHT : 0)).toFixed(4)) : previous?.y ?? 0,
		z: position?.point[2] ?? previous?.z ?? 0,
		rx: position?.rotation[0] ?? previous?.rx ?? 0,
		ry: position?.rotation[1] ?? previous?.ry ?? 0,
		transition: 'linear',
	};
	if (actor) actor.keys.push(key);
	else scene.camera.keys.push({ ...key, cut: false });
	keys.sort((a, b) => a.t - b.t);
	selection.value = { kind: 'key', key: keys.find((k) => k.t === key.t && k.x === key.x)!, actor };
	time.value = key.t;
}

function drop(list: unknown[] | undefined, item: unknown) {
	const i = list?.indexOf(item) ?? -1;
	if (i >= 0) list!.splice(i, 1);
}

function deleteSelection() {
	const scene = current.value;
	if (!scene) return;
	const sel = selection.value;
	switch (sel.kind) {
	case 'key':
		drop(sel.actor?.keys ?? scene.camera.keys, sel.key);
		break;
	case 'actor':
		drop(scene.actors, sel.actor);
		for (const d of scene.dialogue ?? []) {
			if (d.actor === sel.actor.id) delete d.actor;
		}
		break;
	case 'faceKey':
		drop(sel.actor.face?.keys, sel.key);
		break;
	case 'bone':
		drop(sel.actor.bones, sel.bone);
		if (!sel.actor.bones?.length) delete sel.actor.bones;
		break;
	case 'state':
		drop(sel.actor.states, sel.state);
		if (!sel.actor.states?.length) delete sel.actor.states;
		break;
	case 'event':
		drop(scene.events, sel.event);
		break;
	case 'dialogue':
		drop(scene.dialogue, sel.dialogue);
		break;
	case 'sound':
		drop(scene.sounds, sel.sound);
		break;
	}
	selection.value = { kind: 'options' };
}

async function copyText(text: string, message = s('copied')) {
	try {
		await writeText(text);
		toast.info(message);
	} catch (e) {
		toast.error(String(e));
	}
}

async function copyPlay(fromPlayhead = false) {
	const c = current.value;
	if (!c) return;
	const tick = fromPlayhead ? Math.round(time.value * 20) : 0;
	clearTimeout(timer);
	queueRequest(c.id, tick, userStore().minecraftUsername ?? undefined);
	await persist();
	await copyText(tick > 0 ? `function mapcraft:cutscene/play_from {id:${c.id},t:${tick}}` : `function mapcraft:cutscene/play {id:${c.id}}`, s('reloadToPlay'));
}

async function openFile(path: string) {
	if (!current.value) return;
	await persist();
	try {
		await openFunction(`${mapDir}/datapacks/mapcraft-data/data/mapcraft-data/function/cutscene/${current.value.id}/${path}.mcfunction`);
	} catch (e) {
		toast.error(String(e));
	}
}

async function step(back: boolean) {
	clearTimeout(timer);
	await persist();
	try {
		await (back ? undo : redo)();
	} catch (e) {
		fail(e);
	}
}

function keyboard(e: KeyboardEvent) {
	if (e.key === 'Escape') {
		armed.value = false;
		return;
	}
	if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
	const key = e.key.toLowerCase();
	if ((e.ctrlKey || e.metaKey) && !e.altKey && ['z', 'y'].includes(key)) {
		e.preventDefault();
		void step(key === 'z' && !e.shiftKey);
	} else if (e.code === 'Space') {
		e.preventDefault();
		playing.value = !playing.value;
	} else if (key === 'k') {
		addKey();
	} else if (e.key === 'Delete') {
		deleteSelection();
	}
}

function shellCommand(command: ipcCommand) {
	const ret = command.ret.data;
	if (command.ret.command !== shell.name || !ret) return;
	if (ret.type === 'create') {
		createRequest.value++;
	} else if (ret.type === 'open') {
		void router.replace({ query: { id: String(ret.id) } });
	} else if (ret.type === 'delete-point' || ret.type === 'move-point') {
		const scene = data.value?.cutscenes.find((c) => c.id === ret.id);
		if (!scene || !applyPointEdit(scene, { type: ret.type, id: ret.id, actor: ret.actor, index: ret.index, tick: ret.tick }, ret.coordinates)) {
			toast.error(s('pointStale'));
			return;
		}
		selection.value = { kind: 'options' };
		void persist();
	} else if (ret.type === 'add-point' && current.value) {
		const sel = receivePoint(current.value, selection.value, time.value, ret.coordinates, armed.value);
		selection.value = sel;
		if (sel.kind === 'key') time.value = sel.key.t;
		armed.value = false;
		void persist();
	}
}

async function load() {
	const id = current.value?.id ?? (route.query.id ? Number(route.query.id) : undefined);
	const playhead = time.value;
	loading = true;
	try {
		data.value = await loadMapData(mapDir);
		current.value = undefined;
		if (id !== undefined) {
			select(id);
			time.value = Math.min(playhead, duration.value);
		}
	} catch (e) {
		fail(e);
	} finally {
		loading = false;
	}
}

watch(selection, () => {
	armed.value = false;
});
watch(() => route.query.id, (id) => {
	if (id) select(Number(id));
});

onBeforeMount(() => {
	void load();
	offShell = onShellCommand(shellCommand);
	offRestore = onRestore(() => void load());
	window.addEventListener('keydown', keyboard);
	playback = setInterval(() => {
		if (!playing.value) return;
		time.value = Math.min(duration.value, time.value + 0.05);
		if (time.value >= duration.value) playing.value = false;
	}, 50);
});

onUnmounted(() => {
	clearTimeout(timer);
	clearInterval(playback);
	offShell();
	offRestore();
	window.removeEventListener('keydown', keyboard);
	void persist();
});
</script>

<style scoped>
.ed-root > .grow,
.full-height {
	min-height: 0;
}
</style>
