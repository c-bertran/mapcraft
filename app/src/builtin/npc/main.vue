<template>
	<McSplitter direction="horizontal" auto-save-id="npc.h" class="ed-root" style="--state: var(--kind-trg)">
		<McSplitterPanel :default-size="17" :min-size="12" class="ed-side">
			<div class="ed-bar">
				<McInput v-model="search" :placeholder="$t(`${P}.search`)" :aria-label="$t(`${P}.search`)" class="grow" />
				<McButton variant="primary" icon="add" :aria-label="$t(`${P}.create`)" :title="$t(`${P}.create`)" @click="asking = true" />
			</div>
			<div class="ed-count ed-muted">{{ $t(`${P}.count`, { n: npcs.length }) }}</div>
			<McList class="ed-list">
				<McRow v-for="n in shown" :key="n.id" icon="person" :selected="n.id === selId" @click="selId = n.id">
					<span class="ed-name">{{ n.name }}</span>
					<span class="grow" />
					<small class="mono ed-muted">#{{ n.id }}</small>
				</McRow>
				<div v-if="npcs.length && !shown.length" class="ed-muted ed-pad">{{ $t(`${P}.noMatch`) }}</div>
				<McEmpty v-if="!npcs.length" icon="person" :title="$t(`${P}.emptyTitle`)">{{ $t(`${P}.emptyHint`) }}</McEmpty>
			</McList>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="55" :min-size="30">
			<McSplitter v-if="data" direction="vertical" auto-save-id="npc.v" class="np-centre">
				<McSplitterPanel :default-size="50" :min-size="15">
					<McWorld3D ref="view" :world="world" :map-dir="mapDir" :home="home" :paint="paint" :click="pick" :figures="figures">
						<template #notes>{{ $t(`${P}.pickHint`) }}</template>
					</McWorld3D>
				</McSplitterPanel>
				<McSplitterHandle />
				<McSplitterPanel :default-size="50" :min-size="15">
					<DialogueGraph v-if="selected" v-model:selected="selNode" :npc="selected" @edit="edit" />
					<McEmpty v-else icon="forum" :title="$t(`${P}.select`)" />
				</McSplitterPanel>
			</McSplitter>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="28" :min-size="20" class="ed-side ed-right">
			<template v-if="selected && data">
				<header class="ed-head">
					<b class="ed-name">{{ selected.name }}</b>
					<span class="grow" />
					<span v-if="saveError" class="ed-err" :title="saveError"><McIcon name="error" :size="16" />{{ $t(`${P}.saveFail`) }}</span>
					<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.deleteAction`)" @click="remove(selected.id)" />
				</header>
				<div v-if="selNode" class="np-crumb">
					<McButton variant="ghost" :size="24" icon="arrow_back" :label="$t(`${P}.backToNpc`)" @click="selNode = undefined" />
				</div>
				<LineEditor v-if="selLine" :key="selLine.id" :npc="selected" :line="selLine" :map="data" @edit="edit" @remove="removeSelLine" />
				<EntriesEditor v-else-if="selNode === START" :npc="selected" :map="data" @edit="edit" />
				<Inspector v-else :npc="selected" :map="data" @edit="edit" />
			</template>
			<McEmpty v-else icon="person" :title="$t(`${P}.select`)" />
		</McSplitterPanel>
	</McSplitter>
	<McDialog v-model:open="asking" :title="$t(`${P}.create`)">
		<form @submit.prevent="create">
			<McInput v-model="newName" :label="$t(`${P}.createName`)" />
		</form>
		<template #footer>
			<McButton :label="$t(`${P}.cancel`)" @click="asking = false" />
			<McButton variant="primary" :label="$t(`${P}.createAction`)" :disabled="!newName.trim()" @click="create" />
		</template>
	</McDialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { useRoute } from 'vue-router';
import { McButton, McDialog, McEmpty, McIcon, McInput, McList, McRow, McSplitter, McSplitterHandle, McSplitterPanel, McWorld3D } from '@/app/ui';
import { tauriWorld } from '@/app/ui/world/tauri';
import type { Projector } from '@/app/ui/world/camera';
import type { Figure } from '@/app/ui/world/gl';
import { skinOf } from '@/app/ui/world/skins';
import { playerVertices } from '@/app/core/world/skin';
import { onShellCommand } from '@/app/shellWatch';
import { useMapEditor } from '@/app/useMapEditor';
import type { ipcCommand } from '@/types';
import { START, lineOf } from './graph';
import { newNpc, nextId, removeLine, removeNpc, type Npc } from './logic';
import DialogueGraph from './components/graph/DialogueGraph.vue';
import EntriesEditor from './components/EntriesEditor.vue';
import LineEditor from './components/LineEditor.vue';
import Inspector from './components/Inspector.vue';
import shell from './shell';

const P = 'builtin.npc.main';
const { t, mapDir, data, saveError, save, saveUndoable, ready } = useMapEditor('npc', () => refit());
const world = tauriWorld();
const view = ref<InstanceType<typeof McWorld3D>>();

const npcs = computed(() => data.value?.npcs ?? []);
const selId = ref<number>();
const selected = computed(() => npcs.value.find((n) => n.id === selId.value));
const search = ref('');
const shown = computed(() => {
	const q = search.value.trim().toLowerCase();
	return npcs.value.filter((n) => !q || n.name.toLowerCase().includes(q) || String(n.id) === q);
});
// the graph node shown in the inspector: `start`, `l<line id>`, or none for the NPC itself
const selNode = ref<string>();
const selLine = computed(() => {
	const id = selNode.value === undefined ? undefined : lineOf(selNode.value);
	return id === undefined ? undefined : selected.value?.lines.find((l) => l.id === id);
});
watch(selId, () => { selNode.value = undefined; });
const asking = ref(false);
const newName = ref('');

// Framing only moves when NPCs are loaded, created or deleted, not while one is edited.
const home = shallowRef<number[][]>([]);
const refit = () => {
	home.value = npcs.value.map((n) => [n.x, n.y, n.z]);
};

const edit = (fn: (n: Npc) => void, undo?: string) => {
	if (!selected.value) return;
	fn(selected.value);
	if (selLine.value === undefined && selNode.value !== START) selNode.value = undefined;
	void (undo ? saveUndoable(undo) : save());
};

function removeSelLine() {
	const id = selLine.value?.id;
	if (id === undefined) return;
	selNode.value = undefined;
	edit((n) => removeLine(n, id), t(`${P}.dlg.lineDeleted`, { n: id }));
}

function add(name: string | undefined, at?: [number, number, number]) {
	if (!data.value) return;
	const last = npcs.value.at(-1);
	data.value.npcs ??= [];
	const id = nextId(data.value.npcs);
	const npc = newNpc(id, name ?? t(`${P}.defaultName`, { n: id }), at ?? (last ? [last.x + 2, last.y, last.z] : [0, 64, 0]));
	data.value.npcs.push(npc);
	selId.value = id;
	return npc;
}

function create() {
	const name = newName.value.trim();
	if (!name || !add(name)) return;
	newName.value = '';
	asking.value = false;
	refit();
	void save();
}

function remove(id: number) {
	const name = npcs.value.find((n) => n.id === id)?.name ?? String(id);
	removeNpc(data.value!, id);
	if (selId.value === id) selId.value = undefined;
	refit();
	void saveUndoable(t(`${P}.deleted`, { name }));
}

// Each NPC stands in the 3D view with its skin; a skin change waits for the typing to stop (a player name asks Mojang).
const figures = shallowRef<Figure[]>([]);
const figureKey = computed(() => npcs.value.map((n) => `${JSON.stringify(n.skin)}@${n.x},${n.y},${n.z},${n.rx}`).join(';'));
let figureRun = 0;
let figureWait: ReturnType<typeof setTimeout> | undefined;
watch(figureKey, () => {
	clearTimeout(figureWait);
	figureWait = setTimeout(() => {
		const run = ++figureRun;
		void Promise.all(npcs.value.map(async (n) => {
			const skin = await skinOf(n.skin, mapDir);
			return { vertices: playerVertices(skin.slim, n.x, n.y, n.z, n.rx), rgba: skin.rgba };
		})).then((list) => {
			if (run === figureRun) figures.value = list;
		});
	}, figures.value.length ? 400 : 0);
}, { immediate: true });

// The selected NPC gets a 0.6 x 1.8 block box with a yaw arrow; yaw 0 faces south (+z) like an entity.
const box = (n: Npc) => [[-.3, 0, -.3], [.3, 0, -.3], [.3, 0, .3], [-.3, 0, .3]].flatMap(([dx, , dz]) => [[n.x + dx, n.y, n.z + dz], [n.x + dx, n.y + 1.8, n.z + dz]]);

function paint(ctx: CanvasRenderingContext2D, project: Projector) {
	const v = view.value!;
	const panel = v.color('--bg-panel');
	for (const n of npcs.value) {
		const current = n.id === selId.value;
		const c = v.color(current ? '--focus' : '--kind-trg');
		const p = box(n).map((q) => project(q[0], q[1], q[2]));
		ctx.strokeStyle = c;
		ctx.lineWidth = 2;
		ctx.beginPath();
		for (let i = 0; i < 8; i += 2) {
			const [a, b, a2, b2] = [p[i], p[i + 1], p[(i + 2) % 8], p[(i + 3) % 8]];
			if (a && b) { ctx.moveTo(...a); ctx.lineTo(...b); }
			if (a && a2) { ctx.moveTo(...a); ctx.lineTo(...a2); }
			if (b && b2) { ctx.moveTo(...b); ctx.lineTo(...b2); }
		}
		if (current) ctx.stroke();
		const yaw = n.rx * Math.PI / 180;
		const from = project(n.x, n.y + 1.5, n.z);
		const to = project(n.x - Math.sin(yaw), n.y + 1.5, n.z + Math.cos(yaw));
		if (current && from && to) {
			ctx.beginPath();
			ctx.moveTo(...from);
			ctx.lineTo(...to);
			ctx.stroke();
		}
		const head = project(n.x, n.y + 2, n.z);
		if (!head) continue;
		ctx.font = '600 12px sans-serif';
		ctx.textAlign = 'center';
		ctx.lineWidth = 3;
		ctx.strokeStyle = panel;
		ctx.strokeText(n.name, head[0], head[1]);
		ctx.fillStyle = c;
		ctx.fillText(n.name, head[0], head[1]);
	}
}

// The nearest NPC whose projected box (plus a 6 px margin) holds the click.
function pick(x: number, y: number) {
	const project = view.value!.project();
	let best: { id: number, d: number } | undefined;
	for (const n of npcs.value) {
		const p = box(n).map((q) => project(q[0], q[1], q[2])).filter((q) => !!q);
		if (!p.length) continue;
		const xs = p.map((q) => q[0]);
		const ys = p.map((q) => q[1]);
		if (x < Math.min(...xs) - 6 || x > Math.max(...xs) + 6 || y < Math.min(...ys) - 6 || y > Math.max(...ys) + 6) continue;
		const d = Math.hypot((Math.min(...xs) + Math.max(...xs)) / 2 - x, (Math.min(...ys) + Math.max(...ys)) / 2 - y);
		if (!best || d < best.d) best = { id: n.id, d };
	}
	selId.value = best?.id;
}

watch([data, selId], () => view.value?.invalidate(), { deep: true });

// The command palette opens an NPC with `?id=` and the create dialog with `?create=1`.
const route = useRoute();
watch(() => [route.query.id, route.query.create], () => {
	if (route.query.id) selId.value = Number(route.query.id);
	if (route.query.create === '1') asking.value = true;
}, { immediate: true });

const round = (v: number) => Math.round(v * 10) / 10;
const newCommand = async (d: ipcCommand) => {
	if (d.ret.command !== shell.name) return;
	await ready();
	const r = d.ret.data;
	if (r?.type !== 'place' && r?.type !== 'add') return;
	const at: [number, number, number] = [round(r.x), round(r.y), round(r.z)];
	// `place` with no NPC selected creates one, so the in-game button never silently does nothing.
	const n = r.type === 'place' && selected.value ? selected.value : add(undefined, at);
	if (!n) return;
	[n.x, n.y, n.z] = at;
	n.rx = round(r.rx);
	refit();
	void save();
};

const offShell = onShellCommand(newCommand);
onBeforeUnmount(() => {
	clearTimeout(figureWait);
	offShell();
	world.dispose();
});
</script>

<style scoped>
.np-centre { height: 100%; min-height: 0; }
.np-crumb { padding: 4px 8px 0; }
</style>
