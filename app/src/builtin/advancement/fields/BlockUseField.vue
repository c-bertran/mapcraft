<script setup lang="ts">
import './fields.css';
import { locationOf, setLocation, setTool, toolOf } from './blockUse';
import Group from './Group.vue';
import ItemField from './ItemField.vue';
import LocationField from './LocationField.vue';
import { useFields } from './i18n';
import type { Obj } from './shape';

// The `location` of a block-use trigger: loot conditions { location_check, match_tool } as a flat list.
const props = defineProps<{ modelValue?: Obj | Obj[], label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Obj[] | undefined] }>();
const t = useFields();
</script>
<template>
	<Group :label="label">
		<LocationField :model-value="locationOf(modelValue)" :label="t('fields.blockUse.location')" @update:model-value="emit('update:modelValue', setLocation(props.modelValue, $event))" />
		<ItemField :model-value="toolOf(modelValue)" :label="t('fields.blockUse.tool')" @update:model-value="emit('update:modelValue', setTool(props.modelValue, $event))" />
	</Group>
</template>
