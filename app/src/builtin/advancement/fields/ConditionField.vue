<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { McButton } from '@/app/ui';
import Field from './Field.vue';
import Group from './Group.vue';
import { useFields } from './i18n';
import { COND } from './specs';
import { prune, same, type Obj } from './shape';

const props = defineProps<{ kind: string, list?: boolean, modelValue?: unknown, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: unknown] }>();
const t = useFields();
const widget = computed(() => COND[props.kind] ?? { w: 'json' });
const fallback = computed(() => (widget.value.dl ? t(`fields.${widget.value.dl}`) : undefined));
const rows = ref<unknown[]>(Array.isArray(props.modelValue) ? [...props.modelValue] : []);

const filled = (v: unknown) => v !== undefined && v !== '' && (typeof v !== 'object' || v === null || Array.isArray(v) || prune(v as Obj) !== undefined);

function clean(): unknown {
	const out = rows.value.filter(filled);
	return out.length ? out : undefined;
}

function setRow(i: number, v: unknown) {
	rows.value[i] = v;
	emit('update:modelValue', clean());
}

function removeRow(i: number) {
	rows.value.splice(i, 1);
	emit('update:modelValue', clean());
}

watch(() => props.modelValue, (v) => {
	if (props.list && !same(clean(), v)) rows.value = Array.isArray(v) ? [...v] : [];
});
</script>
<template>
	<Group v-if="list" :label="label">
		<div v-for="(r, i) in rows" :key="i" class="ff-opt">
			<div class="ff-grow">
				<Field :w="widget.w" :p="widget.p" :model-value="r" :label="fallback" @update:model-value="setRow(i, $event)" />
			</div>
			<McButton variant="ghost" :size="24" icon="delete" :aria-label="t('fields.common.remove')" @click="removeRow(i)" />
		</div>
		<div><McButton :size="24" icon="add" :label="t('fields.common.addRow')" @click="rows.push(undefined)" /></div>
	</Group>
	<Field v-else :w="widget.w" :p="widget.p" :model-value="modelValue" :label="label ?? fallback" @update:model-value="emit('update:modelValue', $event)" />
</template>
