<template>
	<div ref="stage" class="dg-stage">
		<VueFlow
			:key="npc.id"
			:nodes="graph.nodes"
			:edges="edges"
			:min-zoom=".2"
			:max-zoom="1.5"
			:delete-key-code="null"
			:zoom-on-double-click="false"
			fit-view-on-init
			:is-valid-connection="valid"
			@connect="onConnect"
			@connect-start="onConnectStart"
			@connect-end="onConnectEnd"
			@node-click="emit('update:selected', $event.node.id)"
			@edge-click="pickEdge($event.edge.id)"
			@pane-click="emit('update:selected', undefined); selEdge = undefined"
			@node-drag-stop="onDragStop"
		>
			<template #node-start><StartNode /></template>
			<template #node-line="p"><LineNode :data="p.data" /></template>
		</VueFlow>
		<div class="dg-tools">
			<McButton :size="24" icon="add_comment" :label="$t(`${P}.addLine`)" @click="addAtCentre" />
		</div>
		<div class="dg-hint">{{ $t(`${P}.graphHint`) }}</div>
		<div class="dg-zoom">
			<McButton :size="24" icon="remove" :aria-label="$t(`${P}.zoomOut`)" @click="zoomOut()" />
			<McButton :size="24" :label="$t(`${P}.fit`)" @click="fitView({ padding: .2, maxZoom: 1 })" />
			<McButton :size="24" icon="add" :aria-label="$t(`${P}.zoomIn`)" @click="zoomIn()" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, toRaw, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { VueFlow, useVueFlow, type Edge, type NodeDragEvent } from '@vue-flow/core';
import '@vue-flow/core/dist/style.css';
import { McButton } from '@/app/ui';
import { START, addLine, connect, lineNode, lineOf, place, toGraph, unlink } from '../../graph';
import { removeLine, type Npc } from '../../logic';
import { CTX } from './ctx';
import LineNode from './LineNode.vue';
import StartNode from './StartNode.vue';

const P = 'builtin.npc.main.dlg';
const props = defineProps<{ npc: Npc, selected?: string }>();
const emit = defineEmits<{
	edit: [fn: (npc: Npc) => void, undo?: string];
	'update:selected': [id: string | undefined];
}>();
const { t } = useI18n();
const { zoomIn, zoomOut, fitView, screenToFlowCoordinate, getNodes } = useVueFlow();
const stage = ref<HTMLElement>();
const selEdge = ref<string>();

provide(CTX, { npc: computed(() => props.npc), selected: toRef(props, 'selected') });

const graph = computed(() => toGraph(props.npc));
const edges = computed<Edge[]>(() => graph.value.edges.map((e) => (e.id === selEdge.value ? { ...e, selected: true } : e)));

// Every drawn position is stored with the change, so that nodes laid out automatically never jump afterwards.
const positions = () => getNodes.value.map((n) => [n.id, n.position] as [string, { x: number, y: number }]);
const edit = (fn: (npc: Npc) => void, undo?: string) => emit('edit', (n) => {
	place(n, positions());
	fn(n);
}, undo);

function pickEdge(id: string) {
	selEdge.value = id;
	emit('update:selected', undefined);
}

// A test on a copy: Vue Flow asks before drawing the link
const valid = (c: { id?: string, source: string, target: string, sourceHandle?: string | null }) =>
	!!c.id || connect(structuredClone(toRaw(props.npc)), c.source, c.sourceHandle, c.target, '');

let dragFrom: { source: string, handle: string | null } | undefined;
let connected = false;

function onConnectStart(e: { nodeId?: string, handleId: string | null, handleType?: string }) {
	connected = false;
	dragFrom = e.handleType === 'source' && e.nodeId ? { source: e.nodeId, handle: e.handleId } : undefined;
}

function onConnect(c: { source: string, target: string, sourceHandle?: string | null }) {
	connected = true;
	edit((n) => { connect(n, c.source, c.sourceHandle, c.target, t(`${P}.newChoice`)); });
}

// Dropped on the empty canvas: a new line there, linked from the port.
function onConnectEnd(e?: MouseEvent | TouchEvent) {
	const from = dragFrom;
	dragFrom = undefined;
	if (connected || !from || !(e instanceof MouseEvent) || !(e.target as Element | null)?.closest('.vue-flow__pane')) return;
	const at = screenToFlowCoordinate({ x: e.clientX, y: e.clientY });
	let id: number | undefined;
	edit((n) => { id = addLine(n, t(`${P}.newLine`), { x: at.x, y: at.y - 12 }, from, t(`${P}.newChoice`)).id; });
	if (id !== undefined) emit('update:selected', lineNode(id));
}

function addAtCentre() {
	const r = stage.value?.getBoundingClientRect();
	const at = r ? screenToFlowCoordinate({ x: r.left + r.width / 2 - 115, y: r.top + r.height / 2 - 60 }) : { x: 0, y: 0 };
	let id: number | undefined;
	edit((n) => { id = addLine(n, t(`${P}.newLine`), at).id; });
	if (id !== undefined) emit('update:selected', lineNode(id));
}

const onDragStop = (_: NodeDragEvent) => edit(() => {});

function key(e: KeyboardEvent) {
	const el = e.target as HTMLElement | null;
	if ((e.key !== 'Delete' && e.key !== 'Backspace') || el?.closest('input, textarea, select, [contenteditable], [role=combobox]')) return;
	if (selEdge.value) {
		const id = selEdge.value;
		selEdge.value = undefined;
		edit((n) => unlink(n, id), t(`${P}.linkDeleted`));
		return;
	}
	const line = props.selected === undefined || props.selected === START ? undefined : lineOf(props.selected);
	if (line === undefined) return;
	emit('update:selected', undefined);
	edit((n) => removeLine(n, line), t(`${P}.lineDeleted`, { n: line }));
}

onMounted(() => window.addEventListener('keydown', key));
onBeforeUnmount(() => window.removeEventListener('keydown', key));
</script>

<style scoped>
.dg-stage { position: relative; height: 100%; min-height: 0; overflow: hidden; background: var(--bg-sunken); background-image: radial-gradient(circle, color-mix(in srgb, var(--text-faint) 35%, transparent) 1px, transparent 1.2px); background-size: 20px 20px; }
.dg-tools { position: absolute; left: 10px; top: 10px; z-index: 5; display: flex; gap: 4px; }
.dg-hint { position: absolute; left: 10px; bottom: 10px; z-index: 5; pointer-events: none; font-size: var(--fs-cap); color: var(--text-muted); background: var(--bg-panel); border: 1px solid var(--border); border-radius: var(--r-chip); padding: 2px 6px; max-width: 60%; }
.dg-zoom { position: absolute; right: 10px; bottom: 10px; z-index: 5; display: flex; gap: 4px; }
.dg-stage :deep(.vue-flow) { background: transparent; }
.dg-stage :deep(.vue-flow__edge-path) { stroke: var(--border-strong); stroke-width: 2; }
.dg-stage :deep(.vue-flow__edge.entry .vue-flow__edge-path) { stroke: color-mix(in srgb, var(--accent) 70%, var(--border-strong)); }
.dg-stage :deep(.vue-flow__edge.choice .vue-flow__edge-path) { stroke: color-mix(in srgb, var(--warning) 60%, var(--border-strong)); }
.dg-stage :deep(.vue-flow__edge.alt .vue-flow__edge-path) { stroke-dasharray: 5 4; }
.dg-stage :deep(.vue-flow__edge.selected .vue-flow__edge-path), .dg-stage :deep(.vue-flow__edge:hover .vue-flow__edge-path) { stroke: var(--focus); stroke-width: 3; }
.dg-stage :deep(.vue-flow__connection-path) { stroke: var(--focus); stroke-width: 2; stroke-dasharray: 5 4; }
.dg-stage :deep(.vue-flow__node) { cursor: default; }
</style>
