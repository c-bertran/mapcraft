<template>
	<number-range-type v-model="data" :label="$capitalize($t('builtin.advancement.interface.biome.light'))" />
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import numberRangeType from '../type/numberRange.vue';
import { light, numberRange } from '../../model';

export default defineComponent({
	name: 'InterfaceLight',
	components: {
		numberRangeType
	},
	props: {
		modelValue: {
			type: Object as PropType<light | null>,
			required: false,
			default: {} as light
		},
		dense: {
			type: Boolean,
			required: false,
			default: false
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<number | numberRange | null>(props.modelValue?.light ?? null);

		watch(data, (value) => emit('update:modelValue', value === null ? null : { light: value }), { deep: true });
		
		return {
			data
		};
	}
});
</script>