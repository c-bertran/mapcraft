<template>
	<block-item v-model="data.blocks" :block="true" :item="false" />
	<type-state v-model="data.state" />
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import BlockItem from '../../select/blockItem.vue';
import TypeState from '../../type/state.vue';
import type { state } from '../../../model';
interface slide_down_block { blocks: string | null; state: state | null }

export default defineComponent({
	name: 'TabSlideDownBlock',
	components: {
		BlockItem,
		TypeState
	},
	props: {
		modelValue: {
			type: Object as PropType<slide_down_block>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<slide_down_block>({
			blocks: props.modelValue.blocks ?? null,
			state: props.modelValue.state ?? null
		} as slide_down_block);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
