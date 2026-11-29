<template><div class="column gap-2">
<McInput v-model="$props.modelValue.name" :label="$capitalize($t('builtin.cutscene.option.name'))" />
<McInput v-model="$props.modelValue.description" :label="$capitalize($t('builtin.cutscene.option.description'))" />
<label><input v-model="$props.modelValue.smooth" type="checkbox" /> {{ $capitalize($t('builtin.cutscene.option.smooth.label')) }} <br /> {{ $capitalize($t('builtin.cutscene.option.smooth.desc')) }}</label>
<fieldset><legend>{{ $capitalize($t('builtin.cutscene.option.end.title')) }}</legend>
<template v-for="mode of modes" :key="mode">
<label><input type="radio" :checked="$props.modelValue.end.mode === mode" @change="setMode(mode)" /> {{ $capitalize($t(`builtin.cutscene.option.end.${mode}.label`)) }} <br /> {{ $capitalize($t(`builtin.cutscene.option.end.${mode}.desc`)) }}</label><br />
</template>
<div v-if="$props.modelValue.end.mode === 'point'" class="row gap-1">
<McInput v-for="axis of axes" :key="axis" v-model.number="($props.modelValue.end as Point)[axis]" type="number" :step="0.01" :label="axis" />
</div></fieldset></div></template>
<script lang="ts">
import { McInput } from '@/app/ui';
import { defineComponent, PropType } from 'vue';
import { EYE_HEIGHT } from '@/app/core/mapFile';
import { cutscene, end } from '../interface';

type Point = Extract<end, { mode: 'point' }>;

export default defineComponent({
	name: 'OptionModal',
	components: { McInput },
	props: {
		modelValue: {
			type: Object as PropType<cutscene>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props) {
		// The point mode starts from the first key's place, at the feet.
		const setMode = (mode: end['mode']) => {
			const k = props.modelValue.keys[0];
			props.modelValue.end = mode === 'point'
				? { mode, x: k?.x ?? 0, y: Number(((k?.y ?? EYE_HEIGHT) - EYE_HEIGHT).toFixed(2)), z: k?.z ?? 0, rx: k?.rx ?? 0, ry: 0 }
				: { mode };
		};
		return {
			modes: ['origin', 'last', 'point'] as const,
			axes: ['x', 'y', 'z', 'rx', 'ry'] as const,
			setMode
		};
	}
});
</script>
