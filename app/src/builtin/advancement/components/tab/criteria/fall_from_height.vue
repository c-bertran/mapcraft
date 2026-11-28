<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.select.entity'))"
			class="m-1"
		>
			<interface-entity v-model="data.player" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.interface.entityPlayer.distance'))"
			class="m-1"
		>
			<interface-distance v-model="data.distance" />
		</McSection>
		<McSection
			:title="$capitalize($t('builtin.advancement.trigger.location'))"
			class="m-1"
		>
			<interface-biome v-model="data.start_position" />
		</McSection>
	</div>
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import interfaceBiome from '../../interface/biome.vue';
import interfaceDistance from '../../interface/distance.vue';
import interfaceEntity from '../../interface/entityPlayer.vue';

import type { fall_from_height } from '../../../interfaces/1.20';
import type { biome } from '../../../model';

export default defineComponent({
	name: 'TabFallFromHeight',
	components: {
		McSection,
		interfaceBiome,
		interfaceDistance,
		interfaceEntity
	},
	props: {
		modelValue: {
			type: Object as PropType<fall_from_height>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<fall_from_height>({
			player: props.modelValue.player ?? null,
			start_position: props.modelValue.start_position ?? {} as biome,
			distance: props.modelValue.distance ?? null
		} as fall_from_height);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>