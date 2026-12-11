<script setup lang="ts">
import { computed, ref } from 'vue';
import { McButton, McMenu } from '@/app/ui';
import './fields.css';
import { useFields } from './i18n';
import type { Obj } from './shape';

// Progressive disclosure: the optional keys already set (or added) get a row (slot named after the key) with a remove
// button; the others sit behind the "Add condition" menu. Labels: fields.<prefix>.<key>.
const props = defineProps<{ keys: readonly string[], value?: Obj, prefix: string }>();
const emit = defineEmits<{ add: [key: string], remove: [key: string] }>();
const t = useFields();
const added = ref<string[]>([]);
const shown = computed(() => props.keys.filter((k) => added.value.includes(k) || props.value?.[k] !== undefined));
const items = computed(() => props.keys.filter((k) => !shown.value.includes(k)).map((id) => ({ id, label: t(`fields.${props.prefix}.${id}`) })));
const add = (k: string) => { added.value.push(k); emit('add', k); };
const remove = (k: string) => { added.value = added.value.filter((x) => x !== k); emit('remove', k); };
</script>
<template>
	<div v-for="k in shown" :key="k" class="ff-opt">
		<div class="ff-grow"><slot :name="k" /></div>
		<McButton variant="ghost" :size="24" icon="close" :aria-label="t('fields.common.remove')" @click="remove(k)" />
	</div>
	<McMenu v-if="items.length" type="dropdown" :items="items" @select="add">
		<McButton :size="24" icon="add" :label="t('fields.common.add')" />
	</McMenu>
</template>
