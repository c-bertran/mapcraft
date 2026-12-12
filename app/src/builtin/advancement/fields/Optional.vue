<script setup lang="ts">
import { computed, ref } from 'vue';
import { McButton, McMenu } from '@/app/ui';
import { useFields } from './i18n';

const props = defineProps<{ keys: readonly string[], value?: Record<string, unknown>, prefix: string }>();
const emit = defineEmits<{ add: [key: string], remove: [key: string] }>();
const t = useFields();
const added = ref<string[]>([]);
const shown = computed(() => props.keys.filter((k) => added.value.includes(k) || props.value?.[k] !== undefined));
const items = computed(() => props.keys.filter((k) => !shown.value.includes(k)).map((id) => ({ id, label: t(`fields.${props.prefix}.${id}`) })));

function add(key: string) {
	added.value.push(key);
	emit('add', key);
}

function remove(key: string) {
	added.value = added.value.filter((k) => k !== key);
	emit('remove', key);
}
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
