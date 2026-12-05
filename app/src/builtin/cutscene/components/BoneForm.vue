<template>
	<div class="cs-pad">
		<McInput v-model.number="bone.t" :label="$t('builtin.cutscene.seq.time')" type="number" :min="0" :step="0.05" suffix="s" />
		<McSelect v-model="bone.part" :options="rig?.parts.map((p) => p.id) ?? [bone.part]" :label="$t('builtin.cutscene.seq.bonePart')" />
		<div>
			<div class="cs-label">{{ $t('builtin.cutscene.seq.boneRotation') }}</div>
			<div class="cs-cols"><McInput v-for="axis in ['rx', 'ry', 'rz'] as const" :key="axis" v-model.number="bone[axis]" type="number" :step="5" :prefix="axis" suffix="°" /></div>
			<div class="cs-hint">{{ $t('builtin.cutscene.seq.boneHint') }}</div>
		</div>
		<McSelect v-model="bone.transition" :options="transitions" :label="$t('builtin.cutscene.seq.transition')" />
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McInput, McSelect } from '@/app/ui';
import type { Bone, Rig } from '../interface';

defineProps<{ bone: Bone, rig?: Rig }>();
const { t } = useI18n();
const transitions = computed(() => (['linear', 'ease', 'ease_in', 'ease_out', 'ease_in_out'] as const).map((value) => ({ value, label: t(`builtin.cutscene.seq.${value}`) })));
</script>
