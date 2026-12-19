<template>
	<div v-if="npc" class="dn" :class="{ sel: ctx.selected.value === START }">
		<div class="hd"><McIcon name="play_arrow" /><b>{{ $t(`${P}.start`) }}</b></div>
		<div v-for="(e, i) in npc.entries" :key="i" class="row">
			<span class="n">{{ i + 1 }}</span>
			<span class="tx">{{ e.when ? `${e.when.flag} ${ops[e.when.op]} ${e.when.value}` : $t(`${P}.always`) }}</span>
			<Handle :id="`e${i}`" type="source" :position="Position.Right" class="out" />
		</div>
		<div v-if="fallback !== undefined" class="row muted">
			<span class="tx">{{ $t(`${P}.fallbackLine`, { n: fallback }) }}</span>
		</div>
		<div class="row add" :title="$t(`${P}.addEntryHint`)">
			<span class="tx">+ {{ $t(`${P}.entry`) }}</span>
			<Handle :id="ADD_ENTRY" type="source" :position="Position.Right" class="out add" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, watch } from 'vue';
import { Handle, Position, useVueFlow } from '@vue-flow/core';
import { McIcon } from '@/app/ui';
import { ADD_ENTRY, START } from '../../graph';
import { CTX } from './ctx';

const P = 'builtin.npc.main.dlg';
const ops = { eq: '=', ne: '≠', lt: '<', le: '≤', gt: '>', ge: '≥' } as const;
const ctx = inject(CTX)!;
const { updateNodeInternals } = useVueFlow();
const npc = computed(() => ctx.npc.value);
// with no unconditional entry, the generator starts at the first line
const fallback = computed(() => (npc.value && !npc.value.entries.some((e) => !e.when) ? npc.value.lines[0]?.id : undefined));
watch(() => npc.value?.entries.length, () => void nextTick(() => updateNodeInternals([START])));
</script>

<style scoped>
.dn {
	position: relative;
	width: 190px;
	background: var(--bg-panel);
	border: 1px solid var(--border-strong);
	border-radius: 18px 8px 8px 18px;
	box-shadow: 0 1px 2px rgba(0, 0, 0, .08);
	user-select: none;
	font-size: var(--fs-sm);
}
.dn.sel { outline: 2px solid var(--focus); outline-offset: 1px; }
.hd {
	height: 26px;
	display: flex;
	align-items: center;
	gap: 4px;
	padding: 0 10px 0 12px;
	border-bottom: 1px solid var(--border);
	cursor: grab;
	color: var(--accent);
	background: color-mix(in srgb, var(--accent) 12%, transparent);
	border-radius: 18px 8px 0 0;
}
.hd b { font-weight: 600; text-transform: uppercase; letter-spacing: .04em; font-size: 10px; }
.hd :deep(.ms) { font-size: 16px; }
.row { position: relative; height: 24px; display: flex; align-items: center; gap: 6px; padding: 0 14px 0 12px; font-size: var(--fs-cap); }
.row + .row { border-top: 1px dashed var(--border); }
.row .n { font-family: var(--font-mono); font-size: 10px; color: var(--text-muted); }
.row .tx { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.row.muted .tx { color: var(--text-muted); font-style: italic; }
.row.add .tx { color: var(--text-faint); }
:deep(.vue-flow__handle) {
	width: 11px;
	height: 11px;
	min-width: 0;
	min-height: 0;
	border-radius: 50%;
	background: var(--bg-panel);
	border: 2px solid var(--accent);
}
:deep(.vue-flow__handle:hover) { border-color: var(--focus); background: var(--focus-soft); }
:deep(.vue-flow__handle.add) { border-style: dashed; border-color: var(--border-strong); }
</style>
