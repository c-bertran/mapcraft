<template>
	<number-range
		v-model="data.signal_strength"
		:label="$capitalize($t('builtin.advancement.tab.targetHit.strength'))"
		:min="0" :max="15"
	/>
	<q-separator class="q-mt-md"/>
	<div class="full-width text-center">
		<span class="text-h6 text-weight-light">{{ $capitalize($t('builtin.advancement.select.entity')) }}</span>
	</div>
	<entity v-model="data.projectile" />
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import Entity from '../../interface/entityPlayer.vue';
import NumberRange from '../../type/numberRange.vue';
import { entity, numberRange } from '../../../model';

interface target_hit { signal_strength: number | numberRange | null; projectile: entity | null }

export default defineComponent({
	name: 'TabTargetHit',
	components: {
		Entity,
		NumberRange
	},
	props: {
		modelValue: {
			type: Object as PropType<target_hit>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<target_hit>({
			signal_strength: props.modelValue.signal_strength ?? null,
			projectile: props.modelValue.projectile ?? null
		} as target_hit);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
