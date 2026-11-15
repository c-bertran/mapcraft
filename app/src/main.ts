import { createApp } from 'vue';
import { Quasar } from 'quasar';
import { Window } from '@tauri-apps/api/window';
import 'quasar/dist/quasar.css';
import App from './App.vue';

createApp(App).use(Quasar).mount('#app');

// Outside Tauri (plain browser dev) there is no window API; skip.
if ('__TAURI_INTERNALS__' in window) {
  const main = Window.getCurrent();
  const splash = await Window.getByLabel('splash');
  await main.show();
  await splash?.close();
}
