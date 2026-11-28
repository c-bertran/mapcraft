<template><div class="column gap-2">
<McInput v-model="$props.modelValue.cutscene.name" :label="$capitalize($t('builtin.cutscene.option.name'))" />
<McInput v-model="$props.modelValue.cutscene.description" :label="$capitalize($t('builtin.cutscene.option.description'))" />
<fieldset><legend>{{ $capitalize($t('builtin.cutscene.option.end.title')) }}</legend>
<label><input v-model="$props.modelValue.option.end" type="radio" value="origin" /> {{ $capitalize($t('builtin.cutscene.option.end.origin.label')) }} <br /> {{ $capitalize($t('builtin.cutscene.option.end.origin.desc')) }}</label><br />
<label><input v-model="$props.modelValue.option.end" type="radio" value="last" /> {{ $capitalize($t('builtin.cutscene.option.end.last.label')) }} <br /> {{ $capitalize($t('builtin.cutscene.option.end.last.desc')) }}</label></fieldset></div></template>
<script lang="ts">
import { McInput } from '@/app/ui';
import { defineComponent, PropType } from 'vue';
import { cutscene } from '../interface';

export default defineComponent({
	name: 'OptionModal',
	components: { McInput },
	props: {
		modelValue: {
			type: Object as PropType<cutscene>,
			required: true
		}
	},
	emits: ['update:modelValue']
});
</script>
