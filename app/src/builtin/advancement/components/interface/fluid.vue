<template>
	<McInput :model-value="data.fluids" @update:model-value="v => data.fluids = String(v)" :label="$capitalize($t('builtin.advancement.interface.fluid.id'))" help="minecraft:water or #minecraft:water" />
	<div class="row justify-center pt-2">
		<type-state v-model="data.state" />
	</div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import { McInput } from '@/app/ui';
import typeState from '../type/state.vue';
import { fluid } from '../../model';

// v-model = a 26.x fluid predicate: { fluids: <id | #tag>, state }
export default defineComponent({
	name: 'InterfaceFluid',
	components: {
		McInput, typeState
	},
	props: {
		modelValue: {
			type: Object as PropType<fluid | null>,
			required: false,
			default: () => ({})
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<fluid>({
			fluids: props.modelValue?.fluids ?? null,
			state: props.modelValue?.state ?? null
		});

		watch(data, (after) => emit('update:modelValue', after), { deep: true });

		return { data };
	}
});
</script>
