<template>
	<aside class="ed-side full-height">
		<div class="ed-head justify-between">
			<span>{{ s('list') }}</span>
			<IconBtn icon="add" :label="s('create')" @click="open = true" />
		</div>
		<McList v-if="items.length" class="ed-list">
			<McRow v-for="item in items" :key="item.id" icon="videocam" :selected="item.id === selected" @click="$emit('select', item.id)">
				<span class="ed-name grow">{{ item.name }}</span>
				<span class="ed-muted mono">#{{ item.id }}</span>
				<IconBtn class="cs-del" icon="delete" :label="s('delete')" @click.stop="$emit('delete', item.id)" />
			</McRow>
		</McList>
		<McEmpty v-else icon="videocam" :title="s('empty')">{{ s('emptyHint') }}</McEmpty>
		<McDialog v-model:open="open" :title="s('create')">
			<form @submit.prevent="create">
				<McInput v-model="name" :label="s('createName')" />
			</form>
			<template #footer>
				<McButton :label="s('cancel')" @click="open = false" />
				<McButton variant="primary" :label="s('createAction')" :disabled="!name.trim()" @click="create" />
			</template>
		</McDialog>
	</aside>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { McButton, McDialog, McEmpty, McInput, McList, McRow } from '@/app/ui';
import { useSeq, type Cutscene } from '../interface';
import IconBtn from './IconBtn.vue';

const props = defineProps<{ items: Cutscene[], selected?: number, createRequest: number }>();
const emit = defineEmits<{ select: [id: number], create: [name: string], delete: [id: number] }>();
const s = useSeq();
const open = ref(false);
const name = ref('');
watch(() => props.createRequest, () => {
	open.value = true;
});

function create() {
	if (!name.value.trim()) return;
	emit('create', name.value);
	name.value = '';
	open.value = false;
}
</script>

<style scoped>
.cs-del { opacity: 0; }
.mc-row:hover .cs-del, .mc-row:focus-within .cs-del { opacity: 1; }
</style>
