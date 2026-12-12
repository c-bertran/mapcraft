<script setup lang="ts">
import { computed } from 'vue';
import Field from './Field.vue';
import Group from './Group.vue';
import Optional from './Optional.vue';
import { useFields } from './i18n';
import { setKey } from './shape';
import { SPECS, type Row } from './specs';

const props = defineProps<{ spec: string, modelValue?: any, label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: unknown] }>();
const t = useFields();
const s = computed(() => SPECS[props.spec]);
const key = (r: Row) => (s.value.pre ?? '') + r.key;
const get = (r: Row) => (r.get ? r.get(props.modelValue) : props.modelValue?.[key(r)]);
const name = (r: Row) => (r.l === '' ? undefined : t(`fields.${s.value.prefix}.${r.l ?? r.key}`));
const view = computed(() => Object.fromEntries(s.value.opt.map((r) => [r.key, get(r)])));
const keys = computed(() => s.value.opt.map((r) => r.key));

function set(r: Row, v: unknown) {
	emit('update:modelValue', r.set ? r.set(props.modelValue, v) : setKey(props.modelValue, key(r), v));
}

const optional = (k: string) => s.value.opt.find((r) => r.key === k)!;

function added(k: string) {
	if (optional(k).on) set(optional(k), true);
}
</script>
<template>
	<Group :label="label">
		<Field v-for="r in s.open" :key="r.key" :w="r.w" :p="r.p" :model-value="get(r)" :label="name(r)" @update:model-value="set(r, $event)" />
		<Optional
			v-if="s.opt.length" :keys="keys" :value="view" :prefix="s.prefix"
			@add="added" @remove="set(optional($event), undefined)"
		>
			<template v-for="r in s.opt" :key="r.key" #[r.key]>
				<Field :w="r.w" :p="r.p" :model-value="get(r)" :label="name(r)" @update:model-value="set(r, $event)" />
			</template>
		</Optional>
	</Group>
</template>
