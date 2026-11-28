<template>
	<div class="main-layout">
		<div class="main-body">
			<menu-list />
			<div class="main-content">
				<quasar-page-host>
					<router-view v-slot="{ Component }">
						<transition name="fade">
							<div>
								<!-- DIV is present for transition -->
								<component :is="Component" />
							</div>
						</transition>
					</router-view>
				</quasar-page-host>
			</div>
		</div>
		<status-bar />
	</div>
	<editor-dialog />
	<palette v-model:open="paletteOpen" @action="onAction" />
	<cheat v-model:open="cheatOpen" />
	<mc-toast-host :close-label="$t('layouts.main.closeToast')" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { Dark } from 'quasar';
import { McToastHost } from '@/app/ui';
import { setAfterSave } from '@/app/mapData';
import { globalStore } from '@/store/global';
import MenuList from '@/components/menu/List.vue';
import StatusBar from '@/components/status/StatusBar.vue';
import EditorDialog from '@/components/editor/Dialog.vue';
import Palette from '@/components/palette/Palette.vue';
import Cheat from '@/components/palette/Cheat.vue';
import { goTo } from '@/components/palette/go';
import { GO_KEYS } from '@/app/palette';
import { builtinList } from '@/builtin/front';
import QuasarPageHost from './QuasarPageHost.vue';

// The theme follows the OS (tokens.css); Quasar components still rendered elsewhere follow it too.
Dark.set('auto');

const store = globalStore();
setAfterSave(() => store.noteSave());

const paletteOpen = ref(false);
const cheatOpen = ref(false);
// Palette action ids. `undo` is hidden in the palette until T7.5 wires it here.
const onAction = (id: string) => { console.info(`[PALETTE] action ${id}`); };

let goPending = false;
let goTimer: ReturnType<typeof setTimeout> | undefined;
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

const onKey = (e: KeyboardEvent) => {
	if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
		e.preventDefault();
		paletteOpen.value = !paletteOpen.value;
		return;
	}
	if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || paletteOpen.value || cheatOpen.value) return;
	if (goPending) {
		goPending = false;
		clearTimeout(goTimer);
		const path = GO_KEYS[e.key.toLowerCase()];
		if (path && (path === 'options' || builtinList.some((b) => b.path === path))) {
			e.preventDefault();
			goTo(`/${path}`);
		}
	} else if (e.key.toLowerCase() === 'g') {
		goPending = true;
		goTimer = setTimeout(() => { goPending = false; }, 1500);
	} else if (e.key === '?') {
		cheatOpen.value = true;
	}
};
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<style scoped>
.main-layout { display: flex; flex-direction: column; height: calc(100% - 0px); }
.main-body { flex: 1; display: flex; min-height: 0; }
.main-content { flex: 1; min-width: 0; position: relative; background: var(--bg-panel); }
</style>
