<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.item.item'))"
			class="m-1"
		>
			<item v-model="data.item" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.select.entity'))"
			class="m-1"
		>
			<entity v-model="data.entity" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import Item from '../../interface/item.vue';
import Entity from '../../interface/entityPlayer.vue';
import { player_interacted_with_entity } from '../../../interfaces/1.17_1.19';
import { entity, item } from '../../../model';

export default defineComponent({
	name: 'TabPlayerInteractedWithEntity',
	components: {
		McSection,
		Item,
		Entity
	},
	props: {
		modelValue: {
			type: Object as PropType<player_interacted_with_entity>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<player_interacted_with_entity>({
			item: props.modelValue.item ?? {} as item,
			entity: props.modelValue.entity ?? {} as entity
		} as player_interacted_with_entity);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
