<template>
	<div class="fl-insp">
		<template v-if="!node">
			<McSection v-model:open="open.flow" :title="$t(`${P}.insp.flow`)" :summary="`#${flow.id}`">
				<div class="insp">
					<label>{{ $t(`${P}.name`) }}</label>
					<McInput :model-value="flow.name" :debounce="300" :error="flow.name ? undefined : '!'" @update:model-value="name($event)" />
					<label>{{ $t(`${P}.number`) }}</label>
					<McInput :model-value="flow.id" mono readonly />
					<label>{{ $t(`${P}.enabled`) }}</label>
					<McSwitch :model-value="flow.enabled" :aria-label="$t(`${P}.enabled`)" @update:model-value="editFlow((f) => { f.enabled = $event; })" />
					<label>{{ $t(`${P}.insp.event`) }}</label>
					<span v-if="event" class="fl-line">{{ $t(`${P}.node.${event.type}`) }}</span>
					<span v-else class="mc-chip">{{ $t(`${P}.insp.none`) }}</span>
					<label>{{ $t(`${P}.insp.player`) }}</label>
					<span class="fl-muted">{{ $t(`${P}.insp.${act === 'player' ? 'playerYes' : act === 'entity' ? 'playerEntity' : 'playerNo'}`) }}</span>
					<label>{{ $t(`${P}.insp.nodes`) }}</label>
					<span>{{ flow.nodes.length }}</span>
				</div>
				<div class="fl-muted mt-2">{{ $t(`${P}.oneEvent`) }}</div>
			</McSection>
			<McSection v-model:open="open.files" :title="$t(`${P}.insp.files`)" :summary="String(files.length)">
				<pre v-if="files.length" class="fl-gen">{{ files.map((f) => f.path).join('\n') }}</pre>
				<div v-else class="fl-muted">{{ $t(`${P}.insp.noFile`) }}</div>
			</McSection>
			<McEmpty icon="touch_app" :title="$t(`${P}.insp.clickNode`)" />
		</template>
		<template v-else>
			<header class="fl-head">
				<span class="fl-dot" :style="{ '--c': `var(${COLOR[def.module]})` }" />
				<b>{{ $t(`${P}.module.${def.module}`) }}</b>
				<span class="fl-muted mono">n{{ node.id }}</span>
				<span class="grow" />
				<McButton variant="ghost" :size="24" icon="delete" :aria-label="$t(`${P}.insp.deleteNode`)" @click="$emit('remove')" />
			</header>
			<McSection v-model:open="open.node" :title="$t(`${P}.node.${node.type}`)" :summary="$t(`${P}.kindLong.${def.kind}`)">
				<div :key="`${flow.id}-${node.id}`" class="fl-fields">
					<template v-for="f in fields" :key="f.key">
						<FieldControl :field="f" :model-value="node.with[f.key]" :map="map" :act="act" :flow-id="flow.id" :values="node.with" @update:model-value="setField(f.key, $event)" />
					</template>
					<div v-if="node.type === 'raw.file'" class="fl-muted">{{ $t(`${P}.insp.rawFile`) }}</div>
					<div v-if="!fields.length && node.type !== 'raw.file'" class="fl-muted">—</div>
				</div>
			</McSection>
			<McSection v-model:open="open.gen" :title="$t(`${P}.insp.generated`)" :summary="$t(`${P}.insp.preview`)">
				<template v-for="f in files" :key="f.path">
					<div class="fl-muted mono">{{ f.path }}</div>
					<pre class="fl-gen">{{ f.text }}</pre>
				</template>
				<div v-if="!files.length" class="fl-muted">{{ $t(`${P}.insp.noFile`) }}</div>
			</McSection>
		</template>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue';
import { McButton, McEmpty, McInput, McSection, McSwitch } from '@/app/ui';
import { NODES } from '@/app/core/flow/registry';
import type { Val } from '@/app/core/flow/types';
import type { MapData } from '@/app/core/mapFile';
import { activatorOfFlow, eventOf, previewOf, type Flow, type FlowNode } from '../graph';
import { PREFIX as P } from '../summary';
import { COLOR } from './colors';
import FieldControl from './FieldControl.vue';

// Edits go up as functions applied to the flow or the node: the owner saves and redraws; nothing here mutates the props.
const props = defineProps<{ map: MapData, flow: Flow, node?: FlowNode }>();
const emit = defineEmits<{ edit: [fn: (flow: Flow) => void]; editNode: [fn: (node: FlowNode) => void]; remove: [] }>();
const open = reactive({ flow: true, files: true, node: true, gen: true });
const def = computed(() => NODES[props.node?.type ?? '']);
const event = computed(() => eventOf(props.flow));
const act = computed(() => activatorOfFlow(props.flow, props.map));
// The cooldown only matters when the limit is a cooldown.
const fields = computed(() => def.value.fields.filter((f) => f.key !== 'cooldown' || props.node?.with.limit === 'cooldown'));
const files = computed(() => previewOf(props.map, props.flow.id, props.node?.id));
const editFlow = (fn: (flow: Flow) => void) => emit('edit', fn);
const name = (v: string | number) => { const s = String(v); if (s.trim()) editFlow((f) => { f.name = s; }); };
const setField = (key: string, v: Val) => emit('editNode', (n) => {
	n.with[key] = v;
	// an event of the previous cutscene would be missing: the new cutscene's first event instead
	const ev = NODES[n.type].fields.find((f) => f.kind === 'cutscene_event');
	const first = key === 'cutscene' && ev ? props.map.cutscenes.find((c) => c.id === v)?.events[0]?.id : undefined;
	if (key === 'advancement' && 'criterion' in n.with) n.with.criterion = '';
	if (ev && first !== undefined) n.with[ev.key] = first;
});
</script>

<style scoped>
.fl-insp { display: flex; flex-direction: column; min-height: 0; overflow: auto; }
.fl-head { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-bottom: 1px solid var(--border); font-size: 13px; }
.fl-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
.fl-fields { display: flex; flex-direction: column; gap: 10px; }
.fl-muted { color: var(--text-muted); font-size: 11.5px; }
.fl-line { font-size: var(--fs-sm); }
.fl-gen { margin: 0 0 8px; font: 11px/1.5 var(--font-mono); background: var(--bg-sunken); border: 1px solid var(--border); border-radius: var(--r-chip); padding: 6px 8px; white-space: pre-wrap; word-break: break-all; color: var(--text); }
</style>
