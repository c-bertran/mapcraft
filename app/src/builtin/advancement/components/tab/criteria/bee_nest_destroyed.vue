<template>
	<select-block-item
		v-model="data.blocks"
		:item="false"
		:block="true"
		:label="$capitalize($t('builtin.advancement.select.block'))"
	/>
	<q-input
		v-model.number="data.num_bees_inside"
		type="number"
		min="0"
		:label="$capitalize($t('builtin.advancement.tab.beeNestDestroyed.number'))"
	/>
	<q-list bordered class="q-mt-sm">
		<q-expansion-item
			expand-separator
			icon="category"
			:label="$capitalize($t('builtin.advancement.select.item'))"
			class="q-ma-xs"
		>
			<interface-item v-model="data.item" />
		</q-expansion-item>
	</q-list>
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import SelectBlockItem from '../../select/blockItem.vue';
import InterfaceItem from '../../interface/item.vue';
import type { item } from '../../../model';

interface bee_nest_destroyed { blocks: string | null; item: item; num_bees_inside: number | null }

export default defineComponent({
	name: 'TabBeeNestDestroyed',
	components: {
		SelectBlockItem,
		InterfaceItem
	},
	props: {
		modelValue: {
			type: Object as PropType<bee_nest_destroyed>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<bee_nest_destroyed>({
			blocks: props.modelValue.blocks ?? null,
			item: props.modelValue.item ?? {} as item,
			num_bees_inside: props.modelValue.num_bees_inside ?? null
		} as bee_nest_destroyed);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
