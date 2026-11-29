<template>
 <McButton variant="primary" icon="add" class="full-width" :label="$capitalize($t('builtin.cutscene.list.add'))" @click="createCutsceneModal = true" />
 <div v-for="cutscene in $props.list" :key="cutscene.id" class="entry">
  <button type="button" class="entry-select" :class="{ selected: $props.selected === cutscene.id }" @click="openCutscene(cutscene.id)"><span>{{ cutscene.name }}</span> <span>#{{ cutscene.id }}</span></button>
  <McButton variant="danger" icon="delete" :aria-label="$t('builtin.trigger.main.deleteAction')" @click="deleteCutscene(cutscene.id)" />
 </div>
 <McDialog v-model:open="createCutsceneModal" :title="$capitalize($t('builtin.cutscene.list.add'))">
  <McInput v-model="modalCutsceneName" :label="$capitalize($t('builtin.cutscene.list.addName'))" />
  <template #footer><McButton variant="secondary" icon="close" aria-label="Cancel" @click="createCutsceneModal = false" /><McButton variant="primary" icon="check" aria-label="Create" :disabled="!modalCutsceneName" @click="createCutscene" /></template>
 </McDialog>
</template>
<script lang="ts">
import { McButton, McDialog, McInput } from '@/app/ui';
import { onShellCommand } from '@/app/shellWatch';
import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import { defineComponent, onBeforeMount, onBeforeUnmount, ref, PropType } from 'vue';
import { cutsceneInterface } from '../interface';
import { ipcCommand } from '@/types';
import shell from '../shell';

export default defineComponent({
	name: 'Sidenav',
	components: { McButton, McDialog, McInput },
	props: {
		list: {
			type: Array as PropType<cutsceneInterface[]>,
			required: true
		},
		selected: {
			type: Number,
			required: true
		}
	},
	emits: ['selected', 'created', 'deleted'],
	setup (props, { emit }) {
		let unsubscribe = () => {};
		const drawerOpen = ref<boolean>(false);
		const createCutsceneModal = ref<boolean>(false);
		const modalCutsceneName = ref<string | null>(null);
		// The command that plays it, ready to paste into a function
		const openCutscene = (id: number) => {
			void writeText(`function mapcraft:cutscene/play {id:${id}}`).catch(() => {});
			emit('selected', id);
		};

		const createCutscene = () => {
			if (modalCutsceneName.value) {
				emit('created', modalCutsceneName.value);
				createCutsceneModal.value = false;
				modalCutsceneName.value = null;
			}
		};

		const deleteCutscene = (id: number) => emit('deleted', id);

		const handleCommand = (command: ipcCommand) => {
			if (command.ret.command === shell.name
				&& command.ret.data
				&& command.ret.data.type === 'create')
				createCutsceneModal.value = true;
		};

		onBeforeMount(() => unsubscribe = onShellCommand(handleCommand));
		onBeforeUnmount(() => unsubscribe());

		return {
			drawerOpen,
			createCutsceneModal,
			modalCutsceneName,

			openCutscene,
			createCutscene,
			deleteCutscene
		};
	}
});
</script>

<style scoped>
.entry { display:flex; align-items:center; } .entry-select { flex:1; text-align:left; padding:10px; color:var(--text); background:transparent; border:0; cursor:pointer; } .selected { background:var(--bg-panel); }
</style>
