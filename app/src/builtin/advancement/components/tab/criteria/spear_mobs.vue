<template>
	<number-range v-model="data.count" :label="$capitalize($t('builtin.advancement.interface.item.count'))"/>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import NumberRange from '../../type/numberRange.vue';
import { numberRange } from '../../../model';

interface spear_mobs { count: number | numberRange | null }

export default defineComponent({
	name: 'TabSpearMobs',
	components: {
		NumberRange
	},
	props: {
		modelValue: {
			type: Object as PropType<spear_mobs>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<spear_mobs>({
			count: props.modelValue.count ?? null
		} as spear_mobs);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
