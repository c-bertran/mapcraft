<template>
	<div class="mt-2">
		<McSection
			:title="$capitalize($t('builtin.advancement.select.entity'))"
			class="m-1"
		>
			<interface-entity v-model="data.player" />
		</McSection>
		<McSection title="Source">
			<interface-entity v-model="data.source" />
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

import type { biome, distance, entity } from '../../../model';

interface fall_after_explosion { player: entity | null; start_position: biome | null; distance: distance | null; source: entity | null }

export default defineComponent({
	name: 'TabFallAfterExplosion',
	components: {
		McSection,
		interfaceBiome,
		interfaceDistance,
		interfaceEntity
	},
	props: {
		modelValue: {
			type: Object as PropType<fall_after_explosion>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<fall_after_explosion>({
			player: props.modelValue.player ?? null,
			start_position: props.modelValue.start_position ?? {} as biome,
			distance: props.modelValue.distance ?? null,
			source: props.modelValue.source ?? null
		} as fall_after_explosion);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>