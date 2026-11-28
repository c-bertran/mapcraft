<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
			class="m-1"
		>
			<interface-entity v-model="data.player" />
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

import type { using_item } from '../../../interfaces/1.20';

export default defineComponent({
	name: 'TabUsingItem',
	components: {
		McSection,
		interfaceEntity,
		interfaceItem
	},
	props: {
		modelValue: {
			type: Object as PropType<using_item>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<using_item>({
			player: props.modelValue.player ?? null,
			item: props.modelValue.item ?? null
		} as using_item);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>