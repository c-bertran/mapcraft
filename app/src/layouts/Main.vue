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
	<mc-toast-host :close-label="$t('layouts.main.closeToast')" />
</template>

<script setup lang="ts">
import { Dark } from 'quasar';
import { McToastHost } from '@/app/ui';
import { setAfterSave } from '@/app/mapData';
import { globalStore } from '@/store/global';
import MenuList from '@/components/menu/List.vue';
import StatusBar from '@/components/status/StatusBar.vue';
import EditorDialog from '@/components/editor/Dialog.vue';
import QuasarPageHost from './QuasarPageHost.vue';

// The theme follows the OS (tokens.css); Quasar components still rendered elsewhere follow it too.
Dark.set('auto');

const store = globalStore();
setAfterSave(() => store.noteSave());
</script>

<style scoped>
.main-layout { display: flex; flex-direction: column; height: calc(100% - 0px); }
.main-body { flex: 1; display: flex; min-height: 0; }
.main-content { flex: 1; min-width: 0; position: relative; background: var(--bg-panel); }
</style>
