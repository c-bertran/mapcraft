<template>
	<div class="row inline items-center m-1">
		<span v-if="label" class="mr-2">{{ label }}</span>
		<McInput
			:model-value="minVal" @update:model-value="minVal = $event as number | ''"
			type="number"
			style="max-width: 40%"
			class="pr-4"
			:min="$props.min"
			:max="$props.max"
		/>
		<McInput
			:model-value="maxVal" @update:model-value="maxVal = $event as number | ''"
			type="number"
			class="pr-4"
			:disabled="!toggle"
			:min="typeof minVal === 'number' ? minVal : $props.min"
			:max="$props.max"
		/>
		<McSwitch
			v-model="toggle"
			:label="$capitalize($t('builtin.advancement.type.range'))"
		/>
	</div>
</template>

<script lang="ts">
import { McInput, McSwitch } from '@/app/ui';
import { defineComponent, PropType, ref, watch } from 'vue';

interface range {
	min?: number,
	max?: number
}

export default defineComponent({
 components: { McInput, McSwitch },
	name: 'NumberRange',
	props: {
		modelValue: {
			type: [Object, Number] as PropType<range | number | null>,
			required: false,
			default: null
		},
		min: {
			type: Number,
			required: false,
			default: 0
		},
		max: {
			type: Number,
			required: false,
			default: 64
		},
		dense: {
			type: Boolean,
			required: false,
			default: false
		},
		label: {
			type: String,
			required: false,
			default: null
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const toggle = ref(typeof props.modelValue === 'object' && props.modelValue !== null);
		const getData = (el: range | number | null, min = true) => {
			if (el === null)
				return null;
			if (typeof el === 'number')
				return el;
			return (min)
				? el.min ?? null
				: el.max ?? null;
		};
		const minVal = ref<number | '' | null>(getData(props.modelValue, true));
		const maxVal = ref<number | '' | null>(getData(props.modelValue, false));

		watch([minVal, maxVal, toggle], () => {
			const min = minVal.value === '' ? null : minVal.value;
			const max = maxVal.value === '' ? null : maxVal.value;
			emit('update:modelValue', toggle.value
				? min === null && max === null ? null : { ...(min === null ? {} : { min }), ...(max === null ? {} : { max }) }
				: min);
		});

		return {
			toggle,
			minVal,
			maxVal
		};
	}
});
</script>
