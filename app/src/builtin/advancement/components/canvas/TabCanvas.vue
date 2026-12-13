<script setup lang="ts">
import { computed, defineComponent, h, ref } from 'vue';
import { VueFlow, useVueFlow, type Edge, type Node, type NodeDragEvent, type NodeMouseEvent } from '@vue-flow/core';
import '@vue-flow/core/dist/style.css';
import { McButton } from '@/app/ui';
import { cssColor, plainText, readText, type TabNode } from '../../ops';
import AdvEdge from './AdvEdge.vue';
import AdvNode from './AdvNode.vue';
import { dropTarget, layout, type Place } from './layout';
import { TOAST_SPRITE, backgroundPath, useItem, useSprite } from './sprites';

// readonly: no drag, no add; marked nodes are highlighted.
const props = defineProps<{ tabs: TabNode[], selected?: number, readonly?: boolean, marked?: Set<number> }>();
const emit = defineEmits<{ select: [id: number], add: [parent: number], reparent: [id: number, parent: number] }>();

const TabIcon = defineComponent({
	props: { id: { type: String, default: '' } },
	setup(p) {
		const url = useItem(() => p.id);
		return () => h('img', { class: 'cv-ico', src: url.value, alt: '' });
	}
});

const { viewport } = useVueFlow();
const has = (n: TabNode, id: number | undefined): boolean => n.adv.id === id || n.children.some((c) => has(c, id));
const flat = (n: TabNode): TabNode[] => [n, ...n.children.flatMap(flat)];
const tab = computed(() => props.tabs.find((t) => has(t, props.selected)) ?? (props.readonly ? props.tabs[0] : undefined));
const places = computed(() => (tab.value ? layout(tab.value) : new Map<number, Place>()));
const advs = computed(() => new Map(props.tabs.flatMap(flat).map((n) => [n.adv.id, n.adv])));

const dropNode = ref<number>();
const dropTab = ref<number>();
const rev = ref(0);
const nodes = computed<Node[]>(() => {
	void rev.value;
	return [...places.value].map(([id, p]) => ({
		id: String(id), type: 'adv', position: { ...p }, data: { adv: advs.value.get(id), selected: id === props.selected, drop: id === dropNode.value, mark: props.marked?.has(id) }
	}));
});
// All black outlines go before all white lines, so a sibling's outline never cuts a line where they share the trunk.
const edges = computed<Edge[]>(() => {
	const links = (tab.value ? flat(tab.value) : []).flatMap((n) => n.children.map((c) => ({ source: String(n.adv.id), target: String(c.adv.id) })));
	return ['out', 'line'].flatMap((layer) => links.map((l) => ({ ...l, id: `${layer}-${l.source}-${l.target}`, type: 'adv', data: { layer } })));
});

const onClick = (e: NodeMouseEvent) => emit('select', Number(e.node.id));

function tabAt(e: MouseEvent | TouchEvent): number | undefined {
	const point = 'changedTouches' in e ? e.changedTouches[0] : e;
	const id = document.elementFromPoint(point.clientX, point.clientY)?.closest<HTMLElement>('[data-tab]')?.dataset.tab;
	return id === undefined ? undefined : Number(id);
}

function onDrag(e: NodeDragEvent) {
	dropNode.value = dropTarget(places.value, Number(e.node.id), e.node.position);
	dropTab.value = tabAt(e.event);
}

function onStop(e: NodeDragEvent) {
	const id = Number(e.node.id);
	const to = dropNode.value ?? tabAt(e.event);
	dropNode.value = undefined;
	dropTab.value = undefined;
	rev.value++;
	if (to !== undefined && to !== id && to !== advs.value.get(id)?.parent) emit('reparent', id, to);
}

const bg = useSprite(() => backgroundPath(tab.value?.adv.display.background));
const stageStyle = computed(() => {
	const { x, y, zoom } = viewport.value;
	const size = 32 * zoom;
	return bg.value ? { backgroundImage: `url(${bg.value})`, backgroundSize: `${size}px ${size}px`, backgroundPosition: `${x}px ${y}px` } : {};
});

const preview = ref(false);
const shown = computed(() => (props.selected === undefined ? undefined : advs.value.get(props.selected)));
const icon = useItem(() => shown.value?.display.icon);
const toastBg = useSprite(() => TOAST_SPRITE);
const toastStyle = computed(() => (toastBg.value ? { backgroundImage: `url(${toastBg.value})` } : { background: '#2b2b2b', border: '2px solid #555' }));
const frameColor = computed(() => (shown.value?.display.frame === 'challenge' ? '#ff88ff' : '#ffff00'));
const titleColor = computed(() => cssColor(readText(shown.value?.display.title ?? '').color) ?? '#fff');
</script>
<template>
	<div class="cv">
		<div class="cv-tabs" role="tablist">
			<button
				v-for="t in props.tabs" :key="t.adv.id" type="button" role="tab" :data-tab="t.adv.id" class="cv-tab" :class="{ on: t.adv.id === tab?.adv.id, drop: dropTab === t.adv.id }"
				:aria-selected="t.adv.id === tab?.adv.id" @click="$emit('select', t.adv.id)"
			>
				<TabIcon :id="t.adv.display.icon" />{{ plainText(t.adv.display.title) || t.adv.name }}
			</button>
		</div>
		<div class="cv-stage" :style="stageStyle">
			<VueFlow
				v-if="tab" :key="tab.adv.id" :nodes="nodes" :edges="edges" :min-zoom=".5" :max-zoom="4" :delete-key-code="null" :zoom-on-double-click="false" :nodes-connectable="false" :nodes-draggable="!readonly"
				fit-view-on-init :fit-view-on-init-options="{ maxZoom: 3, padding: .4 }" @node-click="onClick" @node-drag="onDrag" @node-drag-stop="onStop"
			>
				<template #node-adv="p"><AdvNode :data="p.data" /></template>
				<template #edge-adv="p"><AdvEdge v-bind="p" /></template>
			</VueFlow>
			<div class="cv-tools">
				<slot name="tools" />
				<McButton v-if="!readonly" icon="add" :label="$t('builtin.advancement.canvas.addChild')" :disabled="!tab || selected === undefined" @click="$emit('add', selected!)" />
				<McButton icon="notifications" :label="$t('builtin.advancement.canvas.toast')" :disabled="!shown" @click="preview = !preview" />
			</div>
			<div v-if="preview && shown" class="cv-toast" role="status" @click="preview = false">
				<div class="ct" :style="toastStyle">
					<img v-if="icon" class="ct-icon" :src="icon" alt="">
					<div class="ct-head" :style="{ color: frameColor }">{{ $t(`builtin.advancement.canvas.toast_${shown.display.frame ?? 'task'}`) }}</div>
					<div class="ct-title" :style="{ color: titleColor }">{{ plainText(shown.display.title) }}</div>
				</div>
			</div>
			<div v-if="!readonly" class="cv-hint">{{ $t('builtin.advancement.canvas.hint') }}</div>
		</div>
	</div>
</template>

<style scoped>
.cv { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.cv-tabs { display: flex; gap: 4px; padding: 6px 8px 0; background: var(--bg-panel); border-bottom: 1px solid var(--border); overflow-x: auto; flex: none; }
.cv-tab { display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; font: inherit; font-size: var(--fs-sm); color: var(--text-muted); background: var(--bg-sunken); border: 1px solid var(--border); border-bottom: 0; border-radius: 6px 6px 0 0; cursor: pointer; white-space: nowrap; }
.cv-tab.on { color: var(--text); background: var(--bg-panel); font-weight: 600; }
.cv-tab.drop { outline: 2px dashed var(--success); outline-offset: -2px; }
.cv-tab :deep(.cv-ico) { width: 16px; height: 16px; image-rendering: pixelated; }
.cv-stage { position: relative; flex: 1; min-height: 0; overflow: hidden; background-color: #1e1e1e; image-rendering: pixelated; }
.cv-stage :deep(.vue-flow) { background: transparent; }
.cv-stage :deep(.vue-flow__node) { cursor: grab; }
.cv-tools { position: absolute; top: 8px; right: 8px; z-index: 5; display: flex; gap: 6px; }
.cv-hint { position: absolute; left: 10px; bottom: 10px; z-index: 5; pointer-events: none; font-size: var(--fs-cap); color: var(--text-muted); background: var(--bg-panel); border: 1px solid var(--border); border-radius: var(--r-chip); padding: 2px 6px; }
.cv-toast { position: absolute; left: 50%; bottom: 40px; z-index: 6; width: 320px; height: 64px; transform: translateX(-50%); cursor: pointer; }
.ct { position: relative; width: 160px; height: 32px; transform: scale(2); transform-origin: 0 0; background-size: 100% 100%; image-rendering: pixelated; font-family: var(--font-mono); font-size: 8px; line-height: 8px; box-sizing: border-box; }
.ct-icon { position: absolute; left: 8px; top: 8px; width: 16px; height: 16px; image-rendering: pixelated; }
.ct-head { position: absolute; left: 30px; top: 7px; white-space: nowrap; }
.ct-title { position: absolute; left: 30px; top: 18px; width: 125px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>
