<template>
	<div class="row inline items-center q-ma-xs">
		<span v-if="label" class="q-mr-sm">{{ label }}</span>
		<q-input
			v-model.number="minVal"
			type="number"
			outlined
			style="max-width: 40%"
			class="q-pr-md"
			:bottom-slots="false"
			:dense="$props.dense"
			:min="$props.min"
			:max="$props.max"
		/>
		<q-input
			v-model.number="maxVal"
			type="number"
			outlined
			class="q-pr-md"
			:bottom-slots="false"
			:disable="!toggle"
			:dense="$props.dense"
			:min="minVal ?? $props.min"
			:max="$props.max"
		/>
		<q-toggle
			v-model="toggle"
			:label="$capitalize($t('builtin.advancement.type.range'))"
			:dense="$props.dense"
		/>
	</div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';

interface range {
	min?: number,
	max?: number
}

export default defineComponent({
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
