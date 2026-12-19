<template>
	<div
		v-if="node"
		class="fl-node"
		:class="[kind, { sel: ctx.selected.value === node.id, bad: ctx.bad.value.has(node.id), off: !ctx.flow.value?.enabled }]"
		:style="{ '--c': `var(${COLOR[def.module]})`, ...(seq ? { minHeight: `${seq.length * 22 + 40}px` } : {}) }"
	>
		<span v-if="kind === 'event'" class="act">{{ $t(`${P}.act.${act}`) }}</span>
		<Handle v-else :id="IN" type="target" :position="Position.Left" class="in" />
		<div class="hd">
			<b>{{ $t(`${P}.kind.${kind}`) }}</b>{{ $t(`${P}.module.${def.module}`) }}<span class="k">n{{ node.id }}</span>
		</div>
		<div class="bd">
			<div class="t">{{ $t(`${P}.node.${node.type}`) }}</div>
			<div class="s">{{ line }}</div>
		</div>
		<template v-for="(p, i) in ports" :key="p">
			<Handle :id="p" type="source" :position="Position.Right" :class="['out', p]" :style="seq ? { top: `${top(i)}px` } : undefined" />
			<span v-if="p !== OUT" class="pl" :class="p" :style="seq ? { top: `${top(i) - 8}px` } : undefined">{{ seq ? p : $t(`${P}.${p}`) }}</span>
			<button
				v-if="!linked.has(p)"
				type="button"
				class="plus nodrag nopan"
				:class="p"
				:style="seq ? { top: `${top(i)}px` } : undefined"
				:title="$t(`${P}.addNext`)"
				:aria-label="$t(`${P}.addNext`)"
				@click.stop="ctx.openMenu(node.id, p, $event)"
			>+</button>
		</template>
	</div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { useI18n } from 'vue-i18n';
import { Handle, Position } from '@vue-flow/core';
import { NODES, activatorOf } from '@/app/core/flow/registry';
import { IN, OUT, SEQUENCE, portsOf } from '../graph';
import { PREFIX as P, summary } from '../summary';
import { COLOR } from './colors';
import { CTX } from './ctx';

const props = defineProps<{ data: { id: number } }>();
const { t } = useI18n();
const ctx = inject(CTX)!;
const node = computed(() => ctx.flow.value?.nodes.find((n) => n.id === props.data.id));
const def = computed(() => NODES[node.value?.type ?? '']);
const kind = computed(() => def.value.kind);
const ports = computed(() => portsOf(node.value!));
// the outputs of a sequence are stacked, one per line
const seq = computed(() => node.value?.type === SEQUENCE ? ports.value : undefined);
const top = (i: number) => 33 + i * 22;
const linked = computed(() => new Set<string>((ctx.flow.value?.links ?? []).filter((l) => l.from === props.data.id).map((l) => l.port ?? OUT)));
const act = computed(() => ctx.map.value && node.value ? activatorOf(node.value, ctx.map.value) : 'none');
const line = computed(() => ctx.map.value && node.value ? summary(node.value, ctx.map.value, t) : '');
</script>

<style scoped>
.fl-node {
	position: relative;
	width: 210px;
	background: var(--bg-panel);
	border: 1px solid var(--border-strong);
	border-radius: 8px;
	box-shadow: 0 1px 2px rgba(0, 0, 0, .08);
	user-select: none;
	font-size: var(--fs-sm);
}
.fl-node.event { border-radius: 22px 8px 8px 22px; }
.fl-node.sel { outline: 2px solid var(--focus); outline-offset: 1px; }
.fl-node.bad { border-color: var(--danger); }
.fl-node.off { opacity: .55; }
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
	background: color-mix(in srgb, var(--c) 10%, transparent);
	border-radius: 8px 8px 0 0;
}
.event .hd { padding-left: 14px; border-top-left-radius: 22px; }
.hd b { color: var(--c); font-weight: 600; text-transform: uppercase; letter-spacing: .04em; font-size: 10px; }
.hd .k { margin-left: auto; font-family: var(--font-mono); font-size: 10px; color: var(--text-muted); }
.bd { padding: 4px 8px 6px; line-height: 1.3; min-height: 38px; }
.event .bd { padding-left: 14px; }
.t, .s { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.t { font-weight: 600; }
.s { color: var(--text-muted); font-size: var(--fs-cap); min-height: 14px; }
.act {
	position: absolute;
	right: -1px;
	top: -20px;
	font-size: 10px;
	padding: 0 5px;
	line-height: 16px;
	border-radius: 4px 4px 0 0;
	background: var(--bg-panel);
	border: 1px solid var(--border);
	border-bottom: 0;
	color: var(--text-muted);
}
.pl { position: absolute; right: 12px; font-size: 10px; color: var(--text-muted); pointer-events: none; }
.pl.yes { top: 17px; }
.pl.no { top: 39px; }
.plus {
	position: absolute;
	left: calc(100% + 18px);
	width: 18px;
	height: 18px;
	margin-top: -9px;
	padding: 0;
	border-radius: 4px;
	border: 1px dashed var(--border-strong);
	background: var(--bg-panel);
	color: var(--text-muted);
	font-size: 13px;
	line-height: 15px;
	text-align: center;
	cursor: pointer;
}
.plus:hover { border-color: var(--focus); color: var(--accent); }
.plus.out { top: 33px; }
.plus.yes { top: 26px; }
.plus.no { top: 48px; }
:deep(.vue-flow__handle) {
	width: 12px;
	height: 12px;
	min-width: 0;
	min-height: 0;
	border-radius: 50%;
	background: var(--bg-panel);
	border: 2px solid var(--border-strong);
}
:deep(.vue-flow__handle:hover) { border-color: var(--focus); background: var(--focus-soft); }
:deep(.vue-flow__handle.in), :deep(.vue-flow__handle.out) { top: 33px; }
:deep(.vue-flow__handle.yes) { top: 26px; border-color: var(--success); }
:deep(.vue-flow__handle.no) { top: 48px; border-color: var(--danger); }
</style>
