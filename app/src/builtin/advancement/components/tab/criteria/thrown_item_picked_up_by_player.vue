<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
			class="m-1"
		>
			<interface-entity v-model="data.player" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.thrownItemPickedUpByPlayer'))"
			class="m-1"
		>
			<interface-entity v-model="data.entity" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.item.item'))"
			class="m-1"
		>
			<interface-item v-model="data.item" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import interfaceEntity from '../../interface/entityPlayer.vue';
import interfaceItem from '../../interface/item.vue';
import type { thrown_item_picked_up_by_player } from '../../../interfaces/1.20';

export default defineComponent({
	name: 'TabThrownItemPickedUpByPlayer',
	components: {
		McSection,
		interfaceEntity,
		interfaceItem
	},
	props: {
		modelValue: {
			type: Object as PropType<thrown_item_picked_up_by_player>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<thrown_item_picked_up_by_player>({
			player: props.modelValue.player ?? null,
			entity: props.modelValue.entity ?? null,
			item: props.modelValue.item ?? null
		} as thrown_item_picked_up_by_player);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>