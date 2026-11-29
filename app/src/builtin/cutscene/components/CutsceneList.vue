<template>
	<aside class="cs-list">
		<div class="cs-head">
			<span>{{ $t('builtin.cutscene.seq.list') }}</span>
			<McButton variant="ghost" :size="24" icon="add" :aria-label="$t('builtin.cutscene.seq.create')" @click="open = true" />
		</div>
		<McList v-if="items.length" class="cs-items">
			<McRow
				v-for="item in items" :key="item.id"
				icon="videocam" :selected="item.id === selected"
				@click="$emit('select', item.id)"
			>
				<span class="cs-name">{{ item.name }}</span>
				<span class="cs-id">#{{ item.id }}</span>
				<McButton
					class="cs-del" variant="ghost" :size="24" icon="delete" :aria-label="$t('builtin.cutscene.seq.delete')"
					@click.stop="$emit('delete', item.id)"
				/>
			</McRow>
		</McList>
		<McEmpty v-else icon="videocam" :title="$t('builtin.cutscene.seq.empty')">{{ $t('builtin.cutscene.seq.emptyHint') }}</McEmpty>
		<McDialog v-model:open="open" :title="$t('builtin.cutscene.seq.create')">
			<form id="cs-create" @submit.prevent="create">
				<McInput ref="input" v-model="name" :label="$t('builtin.cutscene.seq.createName')" />
			</form>
			<template #footer>
				<McButton :label="$t('builtin.cutscene.seq.cancel')" @click="open = false" />
				<McButton variant="primary" :label="$t('builtin.cutscene.seq.createAction')" :disabled="!name.trim()" @click="create" />
			</template>
		</McDialog>
	</aside>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { McButton, McDialog, McEmpty, McInput, McList, McRow } from '@/app/ui';
import type { Cutscene } from '../interface';

const props = defineProps<{ items: Cutscene[], selected?: number, createRequest: number }>();
const emit = defineEmits<{ select: [id: number], create: [name: string], delete: [id: number] }>();
const open = ref(false);
const name = ref('');
// The in-game "create" command opens the dialog
watch(() => props.createRequest, () => { open.value = true; });

function create() {
	if (!name.value.trim()) return;
	emit('create', name.value);
	name.value = '';
	open.value = false;
}
</script>

<style scoped>
.cs-list{height:100%;display:flex;flex-direction:column;background:var(--bg-panel);min-width:0}
.cs-items{padding:4px;overflow:auto;flex:1;align-content:start}
.cs-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.cs-id{font:400 11.5px var(--font-mono);color:var(--text-faint)}
.cs-del{opacity:0}
.mc-row:hover .cs-del,.mc-row:focus-within .cs-del{opacity:1}
</style>
