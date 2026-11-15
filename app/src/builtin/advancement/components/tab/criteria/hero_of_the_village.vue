<template>
	<interface-biome v-model="data.player['minecraft:location']" />
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import InterfaceBiome from '../../interface/biome.vue';
import { biome } from '../../../model';

// 26.x: the trigger only has "player"; the position check is the player's minecraft:location predicate.
// The generator wraps `player` into { type: entity_properties, entity: this, predicate }.
interface conditions { player?: { 'minecraft:location'?: biome | null } }

export default defineComponent({
	name: 'TabHeroOfTheVillage',
	components: {
		InterfaceBiome
	},
	props: {
		modelValue: {
			type: Object as PropType<conditions>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<{ player: { 'minecraft:location': biome | null } }>({
			player: { 'minecraft:location': props.modelValue.player?.['minecraft:location'] ?? null }
		});

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
