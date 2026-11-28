<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.select.entity'))"
			class="m-1"
		>
			<entity v-model="data.entity" />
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
import Entity from '../../interface/entityPlayer.vue';
import Item from '../../interface/item.vue';
import { thrown_item_picked_up_by_entity } from '../../../interfaces/1.17_1.19';
import { entity, item } from '../../../model';

export default defineComponent({
	name: 'TabThrownItemPickedUpByEntity',
	components: {
		McSection,
		Entity,
		Item
	},
	props: {
		modelValue: {
			type: Object as PropType<thrown_item_picked_up_by_entity>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<thrown_item_picked_up_by_entity>({
			entity: props.modelValue.entity ?? {} as entity,
			item: props.modelValue.item ?? {} as item
		} as thrown_item_picked_up_by_entity);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
