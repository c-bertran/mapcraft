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
import { entity, item } from '../../../model';

interface player_sheared_equipment { entity: entity | null; item: item | null }

export default defineComponent({
	name: 'TabPlayerShearedEquipment',
	components: {
		McSection,
		Item,
		Entity
	},
	props: {
		modelValue: {
			type: Object as PropType<player_sheared_equipment>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<player_sheared_equipment>({
			item: props.modelValue.item ?? null,
			entity: props.modelValue.entity ?? null
		} as player_sheared_equipment);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
