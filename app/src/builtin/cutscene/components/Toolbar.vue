<template>
	<div class="cs-bar">
		<b class="cs-title">{{ cutscene.name }}</b>
		<span class="mc-chip">#{{ cutscene.id }}</span>
		<span class="cs-vsep" />
		<TipButton icon="skip_previous" :label="s('first')" @click="$emit('first')" />
		<TipButton :icon="playing ? 'pause' : 'play_arrow'" :label="s(playing ? 'pause' : 'play')" @click="$emit('play')" />
		<span class="cs-time">{{ fmt(time) }} / {{ fmt(duration) }} s</span>
		<McTooltip :text="s('playGameHint')">
			<McButton variant="primary" :size="24" icon="sports_esports" :label="s('playGame')" @click="$emit('copy', false)" />
		</McTooltip>
		<TipButton icon="skip_next" :label="s('playFrom')" :tip="s('playFromHint')" @click="$emit('copy', true)" />
		<span class="cs-vsep" />
		<TipButton ghost icon="undo" :label="$t('app.undo')" shortcut="Ctrl+Z" @click="$emit('undo')" />
		<TipButton ghost icon="redo" :label="$t('app.redo')" shortcut="Ctrl+Y" @click="$emit('redo')" />
		<span class="cs-vsep" />
		<McTooltip :text="s('addKeyHint')" shortcut="K">
			<McButton :size="24" icon="add" :label="s('addKey')" @click="$emit('addKey')" />
		</McTooltip>
		<span class="grow" />
		<TipButton ghost icon="remove" :label="s('zoomOut')" @click="$emit('zoom', clamp(zoom / 1.25, 20, 300))" />
		<TipButton ghost icon="add" :label="s('zoomIn')" @click="$emit('zoom', clamp(zoom * 1.25, 20, 300))" />
		<McButton :size="24" icon="accessibility_new" :label="s('rigs')" @click="$emit('rigs')" />
		<McButton :size="24" icon="tune" :label="s('options')" @click="$emit('options')" />
	</div>
</template>

<script setup lang="ts">
import { McButton, McTooltip } from '@/app/ui';
import { useSeq, type Cutscene } from '../interface';
import { clamp, fmt } from '../timeline';
import TipButton from './TipButton.vue';

defineProps<{ cutscene: Cutscene, playing: boolean, zoom: number, time: number, duration: number }>();
defineEmits<{ play: [], first: [], copy: [fromPlayhead: boolean], addKey: [], undo: [], redo: [], options: [], rigs: [], zoom: [value: number] }>();
const s = useSeq();
</script>

<style scoped>
.cs-bar {
	display: flex;
	align-items: center;
	gap: 8px;
	min-height: 40px;
	padding: 0 12px;
	background: var(--bg-panel);
	border-bottom: 1px solid var(--border);
	flex-wrap: wrap;
}
.cs-title {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	max-width: 260px;
}
.cs-vsep {
	width: 1px;
	height: 20px;
	background: var(--border);
}
.cs-time {
	font: var(--fs-sm) var(--font-mono);
	min-width: 96px;
	color: var(--text-muted);
}
</style>
