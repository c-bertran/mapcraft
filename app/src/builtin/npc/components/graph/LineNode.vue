<template>
	<div v-if="line" class="dn" :class="[line.speaker, { sel: ctx.selected.value === id, first: isFirst }]">
		<Handle :id="IN" type="target" :position="Position.Left" class="in" />
		<div class="hd">
			<b>{{ $t(`${P}.${line.speaker}`) }}</b>
			<McIcon v-if="line.voice" name="graphic_eq" :title="line.voice" />
			<span v-if="line.effects.length" class="fx" :title="$t(`${P}.effects`)"><McIcon name="bolt" />{{ line.effects.length }}</span>
			<span class="k">#{{ line.id }}</span>
		</div>
		<div class="bd">{{ line.text }}</div>
		<div v-for="(c, j) in line.choices" :key="j" class="row">
			<McIcon v-if="c.when" name="lock" :title="`${c.when.flag} ${ops[c.when.op]} ${c.when.value}`" />
			<span class="tx">{{ c.text }}</span>
			<McIcon v-if="c.effects.length" name="bolt" />
			<span v-if="c.next === undefined" class="end">{{ $t(`${P}.endShort`) }}</span>
			<Handle :id="`c${j}`" type="source" :position="Position.Right" class="out choice" />
		</div>
		<div class="row muted">
			<span class="tx">{{ line.choices.length ? $t(`${P}.otherwise`) : $t(`${P}.then`) }}</span>
			<span v-if="line.next === undefined" class="end">{{ $t(`${P}.endShort`) }}</span>
			<Handle :id="NEXT" type="source" :position="Position.Right" class="out next" />
		</div>
		<div class="row add" :title="$t(`${P}.addChoiceHint`)">
			<span class="tx">+ {{ $t(`${P}.choice`) }}</span>
			<Handle :id="ADD_CHOICE" type="source" :position="Position.Right" class="out add" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, watch } from 'vue';
import { Handle, Position, useVueFlow } from '@vue-flow/core';
import { McIcon } from '@/app/ui';
import { ADD_CHOICE, IN, NEXT, lineNode } from '../../graph';
import { CTX } from './ctx';

const P = 'builtin.npc.main.dlg';
const ops = { eq: '=', ne: '≠', lt: '<', le: '≤', gt: '>', ge: '≥' } as const;
const props = defineProps<{ data: { line?: number } }>();
const ctx = inject(CTX)!;
const { updateNodeInternals } = useVueFlow();
const line = computed(() => ctx.npc.value?.lines.find((l) => l.id === props.data.line));
const id = computed(() => lineNode(props.data.line ?? 0));
// the line a talk starts at when no entry holds
const isFirst = computed(() => ctx.npc.value?.lines[0]?.id === props.data.line && !ctx.npc.value?.entries.some((e) => !e.when));
// handles move when choices come and go: Vue Flow must measure them again
watch(() => line.value?.choices.length, () => void nextTick(() => updateNodeInternals([id.value])));
</script>

<style scoped>
.dn {
	position: relative;
	width: 230px;
	background: var(--bg-panel);
	border: 1px solid var(--border-strong);
	border-radius: 8px;
	box-shadow: 0 1px 2px rgba(0, 0, 0, .08);
	user-select: none;
	font-size: var(--fs-sm);
	--c: var(--warning);
}
.dn.player { --c: var(--kind-trg); }
.dn.sel { outline: 2px solid var(--focus); outline-offset: 1px; }
.dn.first { box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 25%, transparent); }
.hd {
	height: 24px;
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 0 8px;
	border-bottom: 1px solid var(--border);
	font-size: var(--fs-cap);
	color: var(--text-muted);
	cursor: grab;
	background: color-mix(in srgb, var(--c) 12%, transparent);
	border-radius: 8px 8px 0 0;
}
.hd b { color: var(--c); font-weight: 600; text-transform: uppercase; letter-spacing: .04em; font-size: 10px; }
.hd .fx { display: inline-flex; align-items: center; }
.hd .k { margin-left: auto; font-family: var(--font-mono); font-size: 10px; }
.hd :deep(.ms) { font-size: 14px; }
.bd {
	padding: 6px 8px;
	line-height: 1.3;
	display: -webkit-box;
	-webkit-line-clamp: 3;
	-webkit-box-orient: vertical;
	overflow: hidden;
	border-bottom: 1px solid var(--border);
}
.row { position: relative; height: 24px; display: flex; align-items: center; gap: 4px; padding: 0 14px 0 8px; font-size: var(--fs-cap); }
.row + .row { border-top: 1px dashed var(--border); }
.row .tx { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row :deep(.ms) { font-size: 13px; color: var(--text-muted); }
.row.muted .tx { color: var(--text-muted); font-style: italic; }
.row.add .tx { color: var(--text-faint); }
.end { font-size: 10px; color: var(--text-faint); text-transform: uppercase; }
:deep(.vue-flow__handle) {
	width: 11px;
	height: 11px;
	min-width: 0;
	min-height: 0;
	border-radius: 50%;
	background: var(--bg-panel);
	border: 2px solid var(--border-strong);
}
:deep(.vue-flow__handle:hover) { border-color: var(--focus); background: var(--focus-soft); }
:deep(.vue-flow__handle.in) { top: 12px; }
:deep(.vue-flow__handle.choice) { border-color: var(--c); }
:deep(.vue-flow__handle.add) { border-style: dashed; }
</style>
