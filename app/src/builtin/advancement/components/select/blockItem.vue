<template>
	<McCombobox
		v-model="select"



		:options="list"
		:label="label ?? item ? $capitalize($t('builtin.advancement.select.item')) : $capitalize($t('builtin.advancement.select.block'))"


		:error="$props.error ? 'Invalid selection' : undefined"

	/>
</template>

<script lang="ts">
import { McCombobox } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import { registry } from '../../lib/registry';
import { getter, setter } from '../../lib/regMinecraft';

export default defineComponent({
	components: { McCombobox },
	name: 'SelectBlockItem',
	props: {
		modelValue: {
			type: String as PropType<string | null>,
			required: false,
			default: null
		},
		item: {
			type: Boolean,
			required: false,
			default: true
		},
		block: {
			type: Boolean,
			required: false,
			default: true
		},
		label: {
			type: String,
			required: false,
			default: undefined
		},
		dense: {
			type: Boolean,
			required: false,
			default: false
		},
		error: {
			type: Boolean,
			required: false,
			default: false
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const select = ref<string | null>(setter(props.modelValue));
		const elementsList: { label: string, value: string }[] = [];
		const list = ref<{ label: string, value: string }[]>([]);

		const filter = (val: string, update: any) => {
			if (val === '') {
				update(() => {
					list.value = elementsList;
				});
			} else {
				update(() => {
					const needle = val.toLowerCase();
					list.value = elementsList.filter((v) => v.label.toLowerCase().indexOf(needle) > -1);
				});
			}
		};

		onBeforeMount(() => {
			registry(...(props.block ? ['block' as const] : []), ...(props.item ? ['item' as const] : []))
				.forEach((id) => elementsList.push({ label: id.replaceAll('_', ' '), value: id }));
			list.value = elementsList;
			watch(select, (after) => {
				if (after)
					emit('update:modelValue', getter(after));
			});
		});

		return {
			select,
			elementsList,
			list,
			filter
		};
	}
});
</script>
