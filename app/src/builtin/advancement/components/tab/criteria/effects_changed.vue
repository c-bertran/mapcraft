<template>
	<interface-effect v-model="data.effects" />
	<interface-entity v-model="data.source" />
</template>

<script lang="ts">
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import InterfaceEffect from '../../interface/effect.vue';
import InterfaceEntity from '../../interface/entityPlayer.vue';
import { effect, entity } from '../../../model';

interface effects_changed { effects: effect; source: entity | null }

export default defineComponent({
	name: 'TabEffectsChanged',
	components: {
		InterfaceEffect,
		InterfaceEntity
	},
	props: {
		modelValue: {
			type: Object as PropType<effects_changed>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<effects_changed>({
			effects: props.modelValue.effects ?? {} as effect,
			source: props.modelValue.source ?? null
		} as effects_changed);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
