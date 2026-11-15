<template>
	<select-potion v-model="data.potion" />
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import SelectPotion from '../../select/potion.vue';
interface brewed_potion { potion: string | null }

export default defineComponent({
	name: 'TabBrewedPotion',
	components: {
		SelectPotion
	},
	props: {
		modelValue: {
			type: Object as PropType<brewed_potion>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<brewed_potion>({
			potion: props.modelValue.potion ?? null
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
