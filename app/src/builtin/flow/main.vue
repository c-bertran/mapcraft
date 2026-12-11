<template>
	<McSplitter direction="horizontal" class="fl-root">
		<McSplitterPanel :default-size="22" :min-size="16" class="fl-side">
			<McTabs v-model="tab" :tabs="tabs" class="fl-tabs">
				<template #flows>
					<div class="fl-bar">
						<McInput v-model="search" :placeholder="$t(`${P}.search`)" :aria-label="$t(`${P}.search`)" class="grow" />
						<McButton variant="primary" icon="add" :aria-label="$t(`${P}.create`)" :title="$t(`${P}.create`)" @click="create()" />
					</div>
					<div class="fl-count fl-muted">{{ $t(`${P}.count`, { n: flows.length }) }}</div>
					<McList class="fl-list">
						<McRow v-for="f in shown" :key="f.id" :selected="f.id === selId" @click="open(f.id)">
							<span class="fl-state" :class="{ off: !f.enabled }" :title="f.enabled ? $t(`${P}.enabled`) : $t(`${P}.disabled`)" />
							<span class="fl-name">{{ f.name }}</span>
							<span class="grow" />
							<span v-if="eventOf(f)" class="fl-chip" :style="{ '--c': `var(${COLOR[NODES[eventOf(f)!.type].module]})` }" :title="$t(`${P}.node.${eventOf(f)!.type}`)">{{ $t(`${P}.module.${NODES[eventOf(f)!.type].module}`) }}</span>
							<small class="mono fl-muted">#{{ f.id }}</small>
						</McRow>
						<div v-if="flows.length && !shown.length" class="fl-muted fl-pad">{{ $t(`${P}.noMatch`) }}</div>
					</McList>
					<div class="fl-muted fl-pad">{{ $t(`${P}.oneEvent`) }}</div>
				</template>
				<template #nodes>
					<div class="fl-muted fl-pad">{{ $t(`${P}.paletteHint`) }}</div>
					<div v-if="!flow" class="fl-muted fl-pad">{{ $t(`${P}.select`) }}</div>
					<template v-else>
						<template v-for="m in palette" :key="m.module">
							<div class="fl-group"><span class="fl-dot" :style="{ '--c': `var(${COLOR[m.module]})` }" />{{ $t(`${P}.module.${m.module}`) }}</div>
							<div
								v-for="i in m.items" :key="i.type" class="fl-pal" :class="{ dis: i.disabled }" role="button" :tabindex="i.disabled ? -1 : 0" :aria-disabled="!!i.disabled"
								:title="i.disabled ? $t(`${P}.problem.${i.disabled}`) : undefined" @click="i.disabled || add(i.type)" @keydown.enter="i.disabled || add(i.type)"
							>
								<span class="fl-name">{{ $t(`${P}.node.${i.type}`) }}</span>
								<span class="fl-kind">{{ $t(`${P}.kind.${i.def.kind}`) }}</span>
							</div>
						</template>
					</template>
				</template>
				<template #flags>
					<FlagsTab :flags="data?.flags ?? []" @add="addFlag" @edit="editFlag" @remove="removeFlag" />
				</template>
			</McTabs>
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="52" :min-size="30" class="fl-centre">
			<div ref="stage" class="fl-stage">
				<VueFlow
					v-if="flow" :key="flow.id" :nodes="graph.nodes" :edges="edges" :min-zoom=".2" :max-zoom="1.5" :delete-key-code="null" :zoom-on-double-click="false" fit-view-on-init
					:is-valid-connection="valid" @connect="onConnect" @connect-start="onConnectStart" @connect-end="onConnectEnd" @node-click="onNodeClick" @edge-click="onEdgeClick"
					@pane-click="clear" @node-drag-stop="onDragStop"
				>
					<template #node-flow="p"><FlowNode :data="p.data" /></template>
				</VueFlow>
				<McEmpty v-else icon="account_tree" :title="flows.length ? $t(`${P}.select`) : $t(`${P}.emptyTitle`)">{{ $t(`${P}.emptyHint`) }}</McEmpty>
				<div v-if="flow" class="fl-hint">{{ $t(`${P}.hint`) }}</div>
				<div v-if="flow" class="fl-zoom">
					<McButton :size="24" icon="remove" :aria-label="$t(`${P}.zoomOut`)" @click="zoomOut()" />
					<McButton :size="24" :label="$t(`${P}.fit`)" @click="fit()" />
					<McButton :size="24" icon="add" :aria-label="$t(`${P}.zoomIn`)" @click="zoomIn()" />
				</div>
			</div>
			<Problems :list="allProblems" :names="names" @open="openProblem" />
		</McSplitterPanel>
		<McSplitterHandle />
		<McSplitterPanel :default-size="26" :min-size="20" class="fl-side fl-right">
			<template v-if="flow && data">
				<header class="fl-head">
					<span class="fl-state" :class="{ off: !flow.enabled }" />
					<b class="fl-name">{{ flow.name }}</b>
					<span class="grow" />
					<span v-if="saveError" class="fl-err" :title="saveError"><McIcon name="error" :size="16" />{{ $t(`${P}.saveFail`) }}</span>
					<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.deleteAction`)" @click="removeFlow(flow.id)" />
				</header>
				<Inspector :map="data" :flow="flow" :node="node" :tick="tick" @edit="editFlow" @edit-node="editNode" @remove="removeNode(node!.id)" />
			</template>
			<McEmpty v-else icon="account_tree" :title="$t(`${P}.select`)" />
		</McSplitterPanel>
	</McSplitter>
	<NodeMenu v-if="menu && flow && data" :x="menu.x" :y="menu.y" :items="menuItems(flow, data, false)" @pick="pick" @close="menu = undefined" />
</template>

<script setup lang="ts">
import { computed, onBeforeMount, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { VueFlow, useVueFlow, type Edge, type GraphNode, type NodeDragEvent } from '@vue-flow/core';
import '@vue-flow/core/dist/style.css';
import { McButton, McEmpty, McIcon, McInput, McList, McRow, McSplitter, McSplitterHandle, McSplitterPanel, McTabs, useToast } from '@/app/ui';
import { loadMapData, saveMapData } from '@/app/mapData';
import { onRestore, undo } from '@/app/history';
import { mapStore } from '@/store/map';
import { problems } from '@/app/core/flow/check';
import { NODES } from '@/app/core/flow/registry';
import type { MapData } from '@/app/core/mapFile';
import { OUT, eventOf, fromGraph, linkProblem, menuItems, newFlow, newNode, placeAfter, toGraph, type Flow, type Link } from './graph';
import { PREFIX as P } from './summary';
import { COLOR } from './components/colors';
import { CTX } from './components/ctx';
import FlagsTab from './components/FlagsTab.vue';
import FlowNode from './components/FlowNode.vue';
import Inspector from './components/Inspector.vue';
import NodeMenu from './components/NodeMenu.vue';
import Problems from './components/Problems.vue';

const { t } = useI18n();
const toast = useToast();
const route = useRoute();
const router = useRouter();
const mapDir = mapStore().getMapPath().datapack.base.replace(/[\\/]datapacks[\\/]mapcraft-data.*$/, '');
const { zoomIn, zoomOut, fitView, screenToFlowCoordinate } = useVueFlow();

// The map data is plain, edited in place: `tick` tells the template it changed.
const data = shallowRef<MapData>();
const tick = ref(0);
const flows = computed(() => { void tick.value; return data.value?.flows ?? []; });
const selId = ref<number>();
const selNode = ref<number>();
const selEdge = ref<string>();
const flow = computed(() => flows.value.find((f) => f.id === selId.value));
const node = computed(() => { void tick.value; return flow.value?.nodes.find((n) => n.id === selNode.value); });
const search = ref('');
const shown = computed(() => flows.value.filter((f) => !search.value.trim() || `${f.name} #${f.id}`.toLowerCase().includes(search.value.trim().toLowerCase())));
const tab = ref('flows');
const tabs = computed(() => ['flows', 'nodes', 'flags'].map((v) => ({ value: v, label: t(`${P}.tab.${v}`) })));
const stage = ref<HTMLElement>();
const menu = ref<{ x: number, y: number, from?: { node: number, port: string }, at?: { x: number, y: number } }>();

// The graph is read from the yaml again after every edit; selection and the "+" ports are drawn by the nodes themselves.
const graph = computed(() => { void tick.value; return flow.value ? toGraph(flow.value) : { nodes: [], edges: [] }; });
const edges = computed<Edge[]>(() => graph.value.edges.map((e) => e.id === selEdge.value ? { ...e, selected: true } : e));
const allProblems = computed(() => { void tick.value; return data.value ? problems(data.value) : []; });
const bad = computed(() => new Set(allProblems.value.filter((p) => p.flow === selId.value && p.node !== undefined && p.level === 'error').map((p) => p.node!)));
const names = computed(() => new Map(flows.value.map((f) => [f.id, f.name])));
const palette = computed(() => {
	void tick.value;
	const items = flow.value && data.value ? menuItems(flow.value, data.value, true) : [];
	return [...new Set(items.map((i) => i.def.module))].map((module) => ({ module, items: items.filter((i) => i.def.module === module) }));
});
provide(CTX, { map: data, tick, flow, selected: selNode, bad, openMenu: (n, port, e) => { menu.value = { x: e.clientX, y: e.clientY, from: { node: n, port } }; } });

const saveError = ref('');
const errorNotif = (e: unknown) => { toast.error(String(e)); console.error('flow', e); };
let ready = Promise.resolve();
const save = () => saveMapData(mapDir, data.value!).then(() => { saveError.value = ''; }).catch((e) => { saveError.value = String(e); errorNotif(e); });
const changed = () => { tick.value++; void save(); };
const editFlow = (fn: (f: Flow) => void) => { if (flow.value) { fn(flow.value); changed(); } };
const editNode = (fn: (n: Flow['nodes'][number]) => void) => editFlow(() => { if (node.value) fn(node.value); });
/** A deletion: saved, then offered back through the app's undo. */
const deleted = (message: string) => saveMapData(mapDir, data.value!).then(() => toast.info(message, { action: { label: t(`${P}.undo`), run: () => { void undo().catch(errorNotif); } } })).catch(errorNotif);

function open(id: number, n?: number) {
	selId.value = id; selNode.value = n; selEdge.value = undefined;
}
const openProblem = (id: number, n?: number) => open(id, n);
const fit = () => { void fitView({ padding: .2, maxZoom: 1 }); };
const clear = () => { selNode.value = undefined; selEdge.value = undefined; };
function create(type?: string, zone?: number) {
	const f = newFlow(data.value!, type ? t(`${P}.defaultNameOn`, { zone: data.value!.zones.find((z) => z.id === zone)?.name ?? zone }) : t(`${P}.defaultName`), type, zone);
	(data.value!.flows ??= []).push(f);
	changed();
	open(f.id, f.nodes[0]?.id);
	if (!f.nodes.length) tab.value = 'nodes';
	return f;
}
function removeFlow(id: number) {
	const name = names.value.get(id) ?? String(id);
	data.value!.flows = flows.value.filter((f) => f.id !== id);
	if (selId.value === id) { selId.value = undefined; clear(); }
	tick.value++;
	void deleted(t(`${P}.deleted`, { name }));
}
function removeNode(id: number) {
	const f = flow.value;
	if (!f) return;
	f.nodes = f.nodes.filter((n) => n.id !== id);
	f.links = f.links.filter((l) => l.from !== id && l.to !== id);
	clear(); tick.value++;
	void deleted(t(`${P}.nodeDeleted`));
}
function removeLink(id: string) {
	const f = flow.value, e = graph.value.edges.find((x) => x.id === id);
	if (!f || !e) return;
	f.links = f.links.filter((l) => `${l.from}-${l.port ?? OUT}-${l.to}` !== id);
	clear(); tick.value++;
	void deleted(t(`${P}.linkDeleted`));
}

// Adding: from a port's "+" or a link dropped in the background (placed there), from the palette (centre of the view).
function add(type: string, from?: { node: number, port: string }, at?: { x: number, y: number }) {
	const f = flow.value, src = from && f?.nodes.find((n) => n.id === from.node);
	if (!f || !data.value) return;
	const spot = src ? placeAfter(src, from!.port) : at ?? centre();
	const n = newNode(f, data.value, type, spot.x, spot.y);
	if (!n) return;
	f.nodes.push(n);
	if (src) f.links.push({ from: src.id, to: n.id, ...(from!.port === OUT ? {} : { port: from!.port as 'yes' | 'no' }) });
	selNode.value = n.id; selEdge.value = undefined; changed();
}
function centre() {
	const r = stage.value?.getBoundingClientRect();
	return r ? screenToFlowCoordinate({ x: r.left + r.width / 2 - 105, y: r.top + r.height / 2 - 33 }) : { x: 0, y: 0 };
}
function pick(type: string) {
	const m = menu.value;
	menu.value = undefined;
	if (m) add(type, m.from, m.at);
}

// Links: the schema's rules are checked as the link is dragged (valid) and again when it is dropped.
const linkOf = (c: { source: string, target: string, sourceHandle?: string | null }): Link => ({ from: Number(c.source), to: Number(c.target), ...(c.sourceHandle && c.sourceHandle !== OUT ? { port: c.sourceHandle as 'yes' | 'no' } : {}) });
// Vue Flow also runs this on every stored edge (they carry an id) each time `edges` changes: those are links of the yaml,
// always kept (they would read as duplicates of themselves); their problems go to the Problems panel.
const valid = (c: { id?: string, source: string, target: string, sourceHandle?: string | null }) => !!c.id || (!!flow.value && !linkProblem(flow.value, linkOf(c)));
let dragFrom: { node: number, port: string } | undefined, connected = false;
function onConnectStart(e: { nodeId?: string, handleId: string | null, handleType?: string }) {
	connected = false;
	dragFrom = e.handleType === 'source' && e.nodeId ? { node: Number(e.nodeId), port: e.handleId ?? OUT } : undefined;
}
function onConnect(c: { source: string, target: string, sourceHandle?: string | null }) {
	const link = linkOf(c), problem = flow.value && linkProblem(flow.value, link);
	connected = true;
	if (problem) toast.info(t(`${P}.link.${problem}`));
	else editFlow((f) => { f.links.push(link); });
}
// A link dropped in the background opens the same menu as "+", with the node placed there.
function onConnectEnd(e?: MouseEvent | TouchEvent) {
	if (connected || !dragFrom || !(e instanceof MouseEvent) || !(e.target as Element | null)?.closest('.vue-flow__pane')) return;
	const at = screenToFlowCoordinate({ x: e.clientX, y: e.clientY });
	menu.value = { x: e.clientX, y: e.clientY, from: dragFrom, at: { x: at.x, y: at.y - 33 } };
	dragFrom = undefined;
}
function onNodeClick(e: { node: GraphNode }) { selNode.value = Number(e.node.id); selEdge.value = undefined; }
function onEdgeClick(e: { edge: Edge }) { selEdge.value = e.edge.id; selNode.value = undefined; }
const onDragStop = (e: NodeDragEvent) => editFlow((f) => { Object.assign(f, fromGraph(f, e.nodes, graph.value.edges)); });

function key(e: KeyboardEvent) {
	const el = e.target as HTMLElement | null;
	if ((e.key !== 'Delete' && e.key !== 'Backspace') || el?.closest('input, textarea, select, [contenteditable], [role=combobox]') || !flow.value) return;
	if (selEdge.value) removeLink(selEdge.value);
	else if (selNode.value !== undefined) removeNode(selNode.value);
}

// Flags (named integers of the map)
type Flag = NonNullable<MapData['flags']>[number];
const addFlag = (name: string) => { (data.value!.flags ??= []).push({ name, scope: 'map', initial: 0 }); changed(); };
const editFlag = (name: string, change: Partial<Flag>) => { const f = data.value?.flags?.find((x) => x.name === name); if (f) { Object.assign(f, change); changed(); } };
function removeFlag(name: string) {
	data.value!.flags = (data.value!.flags ?? []).filter((f) => f.name !== name);
	tick.value++;
	void deleted(t(`${P}.flags.deleted`, { name }));
}

// ?f=<flow>&n=<node> selects; ?new=<event type>&zone=<id> makes a flow on that event; ?create=1 an empty one. Each is replaced by ?f= so a reload does not repeat it.
async function openQuery() {
	await ready;
	const q = route.query;
	if (!data.value) return;
	if (typeof q.new === 'string' && NODES[q.new]?.kind === 'event') {
		const f = create(q.new, q.zone === undefined ? undefined : Number(q.zone));
		void router.replace({ query: { f: String(f.id), n: String(f.nodes[0]?.id ?? '') } });
	} else if (q.create) {
		const f = create();
		void router.replace({ query: { f: String(f.id) } });
	} else if (q.f !== undefined && flows.value.some((f) => f.id === Number(q.f))) {
		open(Number(q.f), q.n === undefined || q.n === '' ? undefined : Number(q.n));
	}
}
watch(() => route.query, () => { void openQuery(); });

const load = () => loadMapData(mapDir).then((m) => { data.value = m; tick.value++; if (selId.value !== undefined && !flows.value.some((f) => f.id === selId.value)) selId.value = undefined; }).catch(errorNotif);
let offRestore = () => {};
onBeforeMount(() => {
	ready = load().then(() => openQuery());
	offRestore = onRestore(() => { ready = load(); }); // undo/redo rewrote the file
});
onMounted(() => window.addEventListener('keydown', key));
onBeforeUnmount(() => { offRestore(); window.removeEventListener('keydown', key); });
</script>

<style scoped>
.fl-root { height: 100%; min-height: 0; }
.fl-side { display: flex; flex-direction: column; min-height: 0; background: var(--bg-panel); border-right: 1px solid var(--border); }
.fl-right { border-right: 0; border-left: 1px solid var(--border); overflow: auto; }
.fl-tabs { flex: 1; min-height: 0; }
.fl-bar { display: flex; gap: 6px; padding: 8px; }
.fl-count { padding: 0 10px 4px; }
.fl-list { flex: 1; min-height: 0; overflow: auto; padding: 0 4px; }
.fl-pad { padding: 8px 10px; }
.fl-muted { color: var(--text-muted); font-size: 11.5px; }
.fl-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fl-state { width: 8px; height: 8px; border-radius: 50%; background: var(--kind-adv); flex: none; }
.fl-state.off { background: transparent; border: 1.5px solid var(--text-faint); }
.fl-chip { font-size: 10px; padding: 0 5px; border-radius: var(--r-chip); color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 40%, transparent); white-space: nowrap; }
.fl-group { display: flex; align-items: center; gap: 6px; padding: 8px 12px 2px; font-size: 10px; text-transform: uppercase; letter-spacing: .05em; color: var(--text-muted); }
.fl-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
.fl-pal { display: flex; align-items: center; gap: 6px; height: 26px; padding: 0 12px; cursor: pointer; font-size: var(--fs-sm); }
.fl-pal:hover { background: var(--bg-hover); }
.fl-pal.dis { opacity: .5; cursor: not-allowed; }
.fl-kind { margin-left: auto; font-size: 10px; color: var(--text-muted); }
.fl-head { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-bottom: 1px solid var(--border); font-size: 13px; }
.fl-err { display: flex; align-items: center; gap: 4px; color: var(--danger); font-size: var(--fs-sm); }
.fl-centre { display: flex; flex-direction: column; min-height: 0; }
.fl-stage { position: relative; flex: 1; min-height: 0; overflow: hidden; background: var(--bg-sunken); background-image: radial-gradient(circle, color-mix(in srgb, var(--text-faint) 35%, transparent) 1px, transparent 1.2px); background-size: 20px 20px; }
.fl-hint { position: absolute; left: 10px; bottom: 10px; z-index: 5; pointer-events: none; font-size: var(--fs-cap); color: var(--text-muted); background: var(--bg-panel); border: 1px solid var(--border); border-radius: var(--r-chip); padding: 2px 6px; max-width: 70%; }
.fl-zoom { position: absolute; right: 10px; bottom: 10px; z-index: 5; display: flex; gap: 4px; }
/* Vue Flow draws these inside the nodes' parents: reach them through the stage */
.fl-stage :deep(.vue-flow) { background: transparent; }
.fl-stage :deep(.vue-flow__edge-path) { stroke: var(--border-strong); stroke-width: 2; }
.fl-stage :deep(.vue-flow__edge.yes .vue-flow__edge-path) { stroke: color-mix(in srgb, var(--success) 70%, var(--border-strong)); }
.fl-stage :deep(.vue-flow__edge.no .vue-flow__edge-path) { stroke: color-mix(in srgb, var(--danger) 60%, var(--border-strong)); }
.fl-stage :deep(.vue-flow__edge.selected .vue-flow__edge-path), .fl-stage :deep(.vue-flow__edge:hover .vue-flow__edge-path) { stroke: var(--focus); stroke-width: 3; }
.fl-stage :deep(.vue-flow__connection-path) { stroke: var(--focus); stroke-width: 2; stroke-dasharray: 5 4; }
.fl-stage :deep(.vue-flow__node) { cursor: default; }
</style>
