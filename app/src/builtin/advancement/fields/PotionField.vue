<script setup lang="ts">
import IdsField from './IdsField.vue';
import { useFields } from './i18n';

const props = defineProps<{ modelValue?: string, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string | undefined] }>();
const t = useFields();
const base = ['night_vision', 'invisibility', 'leaping', 'fire_resistance', 'swiftness', 'slowness', 'turtle_master', 'water_breathing', 'poison', 'regeneration', 'strength', 'weakness', 'slow_falling'];
// Vanilla potions: no registry for them in core/data, so the list is here.
const options = [
	...['water', 'mundane', 'thick', 'awkward', 'healing', 'strong_healing', 'harming', 'strong_harming', 'luck', 'wind_charged', 'weaving', 'oozing', 'infested'],
	...base, ...base.map((p) => `long_${p}`), ...['leaping', 'swiftness', 'slowness', 'turtle_master', 'poison', 'regeneration', 'strength'].map((p) => `strong_${p}`)
].map((p) => `minecraft:${p}`);
</script>
<template>
	<IdsField
		single :options="options" :model-value="props.modelValue" :label="label ?? t('fields.potion.potion')"
		@update:model-value="emit('update:modelValue', $event as string | undefined)"
	/>
</template>
