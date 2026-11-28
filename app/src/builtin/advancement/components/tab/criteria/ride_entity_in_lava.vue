<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
			class="m-1"
		>
			<interface-entity v-model="data.player" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.tab.rideEntityInLava.startPosition'))"
			class="m-1"
		>
			<interface-biome v-model="data.start_position" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.entityPlayer.distance'))"
			class="m-1"
		>
			<interface-distance v-model="data.distance" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import interfaceEntity from '../../interface/entityPlayer.vue';
import interfaceDistance from '../../interface/distance.vue';
import interfaceBiome from '../../interface/biome.vue';

import type { ride_entity_in_lava } from '../../../interfaces/1.20';

export default defineComponent({
	name: 'TabRideEntityInLava',
	components: {
		McSection,
		interfaceEntity,
		interfaceDistance,
		interfaceBiome,
	},
	props: {
		modelValue: {
			type: Object as PropType<ride_entity_in_lava>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<ride_entity_in_lava>({
			player: props.modelValue.player ?? null,
			start_position: props.modelValue.start_position,
			distance: props.modelValue.distance ?? null
		} as ride_entity_in_lava);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>