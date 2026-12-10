<template>
	<Teleport to="body">
		<div ref="root" class="fl-menu" role="menu" :style="{ left: `${left}px`, top: `${top}px` }" @keydown.esc="$emit('close')">
			<input ref="input" v-model="query" class="fl-menu-search" :placeholder="$t(`${P}.menu.search`)" :aria-label="$t(`${P}.menu.search`)">
			<template v-for="g in groups" :key="g.kind">
				<div class="fl-menu-group">{{ $t(`${P}.menu.${g.kind}s`) }}</div>
				<div
					v-for="i in g.items" :key="i.type" class="fl-menu-item" :class="{ dis: i.disabled }" role="menuitem" :aria-disabled="!!i.disabled"
					:title="i.disabled ? reason(i) : undefined" @click="i.disabled || $emit('pick', i.type)"
				>
					<span class="fl-dot" :style="{ '--c': `var(${COLOR[i.def.module]})` }" />
					<span class="fl-menu-name">{{ i.label }}</span>
					<span class="fl-menu-mod">{{ $t(`${P}.module.${i.def.module}`) }}</span>
				</div>
			</template>
			<div v-if="!groups.length" class="fl-menu-group">{{ $t(`${P}.menu.empty`) }}</div>
		</div>
	</Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { MenuItem } from '../graph';
import { PREFIX as P } from '../summary';
import { COLOR } from './colors';

// A node menu opened at a point of the screen: after a port, or where a link was dropped. Unavailable nodes stay listed, with the reason.
const props = defineProps<{ x: number, y: number, items: MenuItem[] }>();
const emit = defineEmits<{ pick: [type: string]; close: [] }>();
const { t } = useI18n();
const query = ref('');
const root = ref<HTMLElement>();
const input = ref<HTMLInputElement>();
const left = computed(() => Math.max(4, Math.min(props.x, window.innerWidth - 270)));
const top = computed(() => Math.max(4, Math.min(props.y, window.innerHeight - 360)));
const reason = (i: MenuItem) => t(`${P}.problem.${i.disabled}`);
const groups = computed(() => (['event', 'condition', 'action'] as const).map((kind) => ({
	kind,
	items: props.items.filter((i) => i.def.kind === kind).map((i) => ({ ...i, label: t(`${P}.node.${i.type}`) })).filter((i) => i.label.toLowerCase().includes(query.value.trim().toLowerCase())),
})).filter((g) => g.items.length));

const away = (e: PointerEvent) => { if (!root.value?.contains(e.target as Node)) emit('close'); };
onMounted(() => { input.value?.focus(); window.addEventListener('pointerdown', away, true); });
onBeforeUnmount(() => window.removeEventListener('pointerdown', away, true));
</script>

<style scoped>
.fl-menu { position: fixed; z-index: 50; width: 260px; max-height: 340px; overflow: auto; background: var(--bg-elevated, var(--bg-panel)); box-shadow: var(--shadow-pop); border-radius: var(--r-pop); padding: 4px 0; font-size: var(--fs-sm); }
.fl-menu-search { margin: 4px 8px 6px; width: calc(100% - 16px); height: 28px; padding: 0 8px; background: var(--bg-input); color: var(--text); border: 1px solid var(--border-strong); border-radius: var(--r-control); font-size: var(--fs-base); }
.fl-menu-search:focus { outline: 2px solid var(--focus); outline-offset: -1px; }
.fl-menu-group { font-size: 10px; text-transform: uppercase; letter-spacing: .05em; color: var(--text-muted); padding: 6px 10px 2px; }
.fl-menu-item { display: flex; gap: 6px; align-items: center; padding: 3px 10px; height: 26px; cursor: pointer; }
.fl-menu-item:hover { background: var(--bg-hover); }
.fl-menu-item.dis { opacity: .5; cursor: not-allowed; }
.fl-menu-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fl-menu-mod { margin-left: auto; font-size: 10px; color: var(--text-muted); white-space: nowrap; }
.fl-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--c); flex: none; }
</style>
