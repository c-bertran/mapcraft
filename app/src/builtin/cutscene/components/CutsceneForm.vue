<template>
	<div class="cs-pad">
		<McInput v-model="cutscene.name" :label="$t('builtin.cutscene.seq.name')" />
		<McInput v-model="cutscene.description" :label="$t('builtin.cutscene.seq.description')" :rows="2" />
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.duration') }}</div>
			<div class="cs-value">{{ $t('builtin.cutscene.seq.durationValue', { s: Number(duration.toFixed(2)), ticks: Math.round(duration * 20) }) }} <span class="cs-hint">({{ $t('builtin.cutscene.seq.durationHint') }})</span></div>
		</div>
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.endTitle') }}</div>
			<McSegmented :model-value="cutscene.end.mode" :options="modes" :aria-label="$t('builtin.cutscene.seq.endTitle')" @update:model-value="setEnd" />
		</div>
		<template v-if="cutscene.end.mode === 'point'">
			<div>
				<div class="cs-cols"><McInput v-for="axis in ['x', 'y', 'z'] as const" :key="axis" v-model.number="cutscene.end[axis]" type="number" :step="0.1" :prefix="axis" /></div>
				<div class="cs-cols mt-1" style="--n:2"><McInput v-model.number="cutscene.end.rx" type="number" :step="0.1" prefix="yaw" /><McInput v-model.number="cutscene.end.ry" type="number" :step="0.1" prefix="pitch" /></div>
				<div class="cs-hint">{{ $t('builtin.cutscene.seq.pointHint') }}</div>
			</div>
		</template>
		<div class="cs-sep" />
		<div v-for="c in commands" :key="c.label">
			<div class="cs-label">{{ c.label }}</div>
			<div class="cs-line">
				<McInput class="grow" :model-value="c.command" mono readonly />
				<McButton icon="content_copy" :aria-label="$t('builtin.cutscene.seq.copy')" :title="$t('builtin.cutscene.seq.copy')" @click="$emit('copy', c.command)" />
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSegmented } from '@/app/ui';
import type { Cutscene } from '../interface';

const props = defineProps<{ cutscene: Cutscene }>();
defineEmits<{ copy: [command: string] }>();
const { t } = useI18n();
const duration = computed(() => Math.max(0, ...props.cutscene.camera.keys.map((k) => k.t)));
const modes = computed(() => (['origin', 'last', 'point'] as const).map((value) => ({ value, label: t(`builtin.cutscene.seq.${value}`) })));
const commands = computed(() => [
	{ label: t('builtin.cutscene.seq.playCommand'), command: `function mapcraft:cutscene/play {id:${props.cutscene.id}}` },
	{ label: t('builtin.cutscene.seq.stopCommand'), command: 'function mapcraft:cutscene/stop' },
]);

// The point starts at the first camera key, at the feet
function setEnd(mode: 'origin' | 'last' | 'point') {
	if (mode === props.cutscene.end.mode) return;
	const k = props.cutscene.camera.keys[0];
	props.cutscene.end = mode === 'point'
		? { mode, x: k?.x ?? 0, y: Number(((k?.y ?? 1.62) - 1.62).toFixed(2)), z: k?.z ?? 0, rx: k?.rx ?? 0, ry: 0 }
		: { mode };
}
</script>
