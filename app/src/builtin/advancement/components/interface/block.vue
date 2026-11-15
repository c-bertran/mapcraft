<template>
	<block-item v-model="id" :item="false" :label="$capitalize($t('builtin.advancement.interface.common.block'))"/>
	<q-input v-model="tag" :label="$capitalize($t('builtin.advancement.interface.common.tag'))" />
	<q-input v-model="data.nbt" :label="$capitalize($t('builtin.advancement.interface.common.nbt'))" />
	<div class="row justify-center q-pt-sm">
		<state v-model="data.state" />
	</div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import blockItem from '../select/blockItem.vue';
import state from '../type/state.vue';
import { block } from '../../model';
import { splitIdOrTag } from '../../lib/registry';

// v-model = a 26.x block predicate: { blocks: <id | #tag>, state, nbt }
export default defineComponent({
	name: 'InterfaceBlock',
	components: {
		blockItem,
		state
	},
	props: {
		modelValue: {
			type: Object as PropType<block | null>,
			required: false,
			default: () => ({})
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const split = splitIdOrTag(props.modelValue?.blocks);
		const id = ref<string | null>(split.id);
		const tag = ref<string>(split.tag);
		const data = ref({ nbt: props.modelValue?.nbt ?? null, state: props.modelValue?.state ?? null });

		watch([id, tag, data], () => emit('update:modelValue', {
			blocks: tag.value ? `#${tag.value}` : id.value,
			nbt: data.value.nbt,
			state: data.value.state
		}), { deep: true });

		return { id, tag, data };
	}
});
</script>
