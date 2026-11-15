<template>
	<interface-biome v-model="data.start_position" />
	<interface-distance v-model="data.distance" />
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import InterfaceDistance from '../../interface/distance.vue';
import InterfaceBiome from '../../interface/biome.vue';
interface nether_travel { start_position: biome | null; distance: distance }
import { biome, distance } from '../../../model';

export default defineComponent({
	name: 'TabNetherTravel',
	components: {
		InterfaceDistance,
		InterfaceBiome
	},
	props: {
		modelValue: {
			type: Object as PropType<nether_travel>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<nether_travel>({
			start_position: props.modelValue.start_position ?? null,
			distance: props.modelValue.distance ?? {} as distance
		} as nether_travel);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
