<template>
	<McCombobox
		v-model="select"



		:options="list"
		:label="stringLabel"

	/>
</template>

<script lang="ts">
import { McCombobox } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
import { capitalize } from '@/app/plugins/app';
import { useI18n } from 'vue-i18n';
import { registry } from '../../lib/registry';
import { getter, setter } from '../../lib/regMinecraft';


export default defineComponent({
	components: { McCombobox },
	name: 'SelectEntity',
	props: {
		modelValue: {
			type: String as PropType<string | null>,
			required: false,
			default: null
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
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const { t } = useI18n();
		const stringLabel = ref<string>(props.label ?? capitalize(t('builtin.advancement.select.entity')));
		const select = ref<string | null>(setter(props.modelValue));
		const elementsList = ref<string[]>([]);
		const list = ref<string[]>([]);

		const filter = (val: string, update: any) => {
			if (val === '') {
				update(() => {
					list.value = elementsList.value;
				});
			} else {
				update(() => {
					const needle = val.toLowerCase();
					list.value = elementsList.value.filter((v) => v.toLowerCase().indexOf(needle) > -1);
				});
			}
		};

		onBeforeMount(() => {
			elementsList.value = registry('entity_type');
			list.value = elementsList.value;
			watch(select, (after) => {
				if (after)
					emit('update:modelValue', getter(after));
			});
		});

		return {
			stringLabel,
			select,
			elementsList,
			list,
			filter
		};
	}
});
</script>
