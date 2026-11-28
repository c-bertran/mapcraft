<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.select.entity'))"
			class="m-1"
		>
			<interface-entity v-model="data.entity" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.select.item'))"
			class="m-1"
		>
			<interface-item v-model="data.item" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.fishingRodHooked.rod'))"
			class="m-1"
		>
			<interface-item v-model="data.rod" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import InterfaceEntity from '../../interface/entityPlayer.vue';
import InterfaceItem from '../../interface/item.vue';
import { fishing_rod_hooked } from '../../../interfaces/1.17_1.19';
import { entity, item } from '../../../model';

export default defineComponent({
	name: 'TabFishingRodHooked',
	components: {
		McSection,
		InterfaceEntity,
		InterfaceItem
	},
	props: {
		modelValue: {
			type: Object as PropType<fishing_rod_hooked>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<fishing_rod_hooked>({
			entity: props.modelValue.entity ?? {} as entity,
			item: props.modelValue.item ?? {} as item,
			rod: props.modelValue.rod ?? {} as item
		} as fishing_rod_hooked);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
