<template>
	<div class="column items-center width">
		<McButton
			icon="add" aria-label="add"
			class="row"
			@click="addData"
		/>
		<div
			v-for="(_el, i) in data"
			:key="i"
			class="row no-wrap inline"
		>
			<McInput :model-value="data[i]" @update:model-value="data[i] = String($event)" :label="$capitalize($t('builtin.advancement.type.value'))" class="pr-2"/>
			<McButton icon="delete" aria-label="delete" @click="() => removeData(i)"/>
		</div>
	</div>
</template>

<script lang="ts">
import { McInput, McButton } from '@/app/ui';
import { defineComponent, PropType, onBeforeMount, ref, watch } from 'vue';

export default defineComponent({
 components: { McInput, McButton },
	name: 'StringArray',
	props: {
		modelValue: {
			type: [Array, null] as PropType<string[] | null>,
			required: true,
			default: () => []
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<string[]>(props.modelValue ?? []);
		const addData = () => data.value.push('');
		const removeData = (i: number) => data.value.splice(i, 1);

		onBeforeMount(() => watch(data, (val) => emit('update:modelValue', val), { deep: true }));

		return {
			data,
			addData,
			removeData
		};
	}
});
</script>

<style scoped>
.width {
	width: 100%;
}
.row {
	width: 400px;
}
</style>
