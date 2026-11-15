<template>
	<q-input
		v-model="value"
		:dense="$props.dense"
		:label="label ?? undefined"
		:hint="hint"
	/>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';

// No registry list in registries.json for this kind: a plain id input (a #tag where the predicate takes one).
export default defineComponent({
	name: 'SelectStructure',
	props: {
		modelValue: { type: String as PropType<string | null>, required: false, default: null },
		label: { type: String, required: false, default: undefined },
		hint: { type: String, required: false, default: undefined },
		dense: { type: Boolean, required: false, default: false }
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const value = ref<string | null>(props.modelValue);
		watch(value, (after) => emit('update:modelValue', after || null));
		return { value };
	}
});
</script>
