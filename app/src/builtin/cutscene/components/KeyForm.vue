<template>
	<div class="cs-pad">
		<div>
			<div class="cs-line">
				<McInput v-model.number="keyValue.t" class="grow" type="number" :min="0" :step="0.05" suffix="s" :label="$t('builtin.cutscene.seq.time')" />
				<span class="cs-hint tick">{{ $t('builtin.cutscene.seq.tick', { n: Math.round(keyValue.t * 20) }) }}</span>
			</div>
		</div>
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.position') }}</div>
			<div class="cs-cols"><McInput v-for="axis in ['x', 'y', 'z'] as const" :key="axis" v-model.number="keyValue[axis]" type="number" :step="0.1" :prefix="axis" /></div>
		</div>
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.rotation') }}</div>
			<div class="cs-cols" style="--n:2"><McInput v-model.number="keyValue.rx" type="number" :step="0.1" prefix="yaw" /><McInput v-model.number="keyValue.ry" type="number" :step="0.1" prefix="pitch" /></div>
		</div>
		<McSelect v-model="keyValue.transition" :options="transitions" :label="$t('builtin.cutscene.seq.transition')" />
		<div v-if="camera && 'cut' in keyValue">
			<McSwitch v-model="keyValue.cut" :label="$t('builtin.cutscene.seq.cut')" />
			<div class="cs-hint">{{ $t('builtin.cutscene.seq.cutHint') }}</div>
		</div>
		<div class="cs-sep" />
		<div>
			<McButton :variant="armed ? 'primary' : 'secondary'" icon="my_location" :label="$t(armed ? 'builtin.cutscene.seq.armed' : 'builtin.cutscene.seq.takePosition')" @click="$emit('arm')" />
			<div class="cs-hint">{{ $t('builtin.cutscene.seq.armedHint') }}</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput, McSelect, McSwitch } from '@/app/ui';
import type { CameraKey, Key } from '../interface';

defineProps<{ keyValue: Key | CameraKey, camera: boolean, armed: boolean }>();
defineEmits<{ arm: [] }>();
const { t } = useI18n();
const transitions = computed(() => (['linear', 'ease', 'ease_in', 'ease_out', 'ease_in_out'] as const).map((value) => ({ value, label: t(`builtin.cutscene.seq.${value}`) })));
</script>

<style scoped>
.tick{margin:0 0 7px;white-space:nowrap}
</style>
