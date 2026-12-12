<script setup lang="ts">
import { ref, watch } from 'vue';
import { McButton } from '@/app/ui';
import Field from './Field.vue';
import Group from './Group.vue';
import { useFields } from './i18n';
import { CONV } from './rows';
import { same } from './shape';
import { SPECS } from './specs';

const props = defineProps<{ modelValue?: unknown, conv: string, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: unknown] }>();
const t = useFields();
const { spec, blank, to, from } = CONV[props.conv];
const { prefix, open } = SPECS[spec];
const rows = ref(to(props.modelValue));
watch(rows, (r) => emit('update:modelValue', from(r)), { deep: true });
watch(() => props.modelValue, (v) => {
	if (!same(from(rows.value), v)) rows.value = to(v);
});
</script>
<template>
	<Group :label="label">
		<div v-for="(r, i) in rows" :key="i" class="ff-opt">
			<Group class="ff-grow">
				<Field
					v-for="f in open" :key="f.key" :w="f.w" :p="f.p" :model-value="r[f.key]" :label="t(`fields.${prefix}.${f.l ?? f.key}`)"
					@update:model-value="r[f.key] = $event"
				/>
			</Group>
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="t(`fields.${prefix}.remove`)" @click="rows.splice(i, 1)" />
		</div>
		<div><McButton :size="24" icon="add" :label="t(`fields.${prefix}.add`)" @click="rows.push({ ...blank })" /></div>
	</Group>
</template>
