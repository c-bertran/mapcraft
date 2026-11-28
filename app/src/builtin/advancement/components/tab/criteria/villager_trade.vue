<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.villagerTrade.villager'))"
			class="m-1"
		>
			<entity v-model="data.villager" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.select.item'))"
			class="m-1"
		>
			<item v-model="data.item" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import Item from '../../interface/item.vue';
import Entity from '../../interface/entityPlayer.vue';
import { villager_trade } from '../../../interfaces/1.17_1.19';
import { entity, item } from '../../../model';

export default defineComponent({
	name: 'TabVillagerTrade',
	components: {
		McSection,
		Item,
		Entity
	},
	props: {
		modelValue: {
			type: Object as PropType<villager_trade>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<villager_trade>({
			item: props.modelValue.item ?? {} as item,
			villager: props.modelValue.villager ?? {} as entity
		} as villager_trade);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
