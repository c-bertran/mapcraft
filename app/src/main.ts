import { Window } from '@tauri-apps/api/window';
import './sass/css.sass';
import './ui/tokens.css';
import './ui/base.css';
import './ui/layout.css';

import { createApp } from 'vue';
import { createI18n } from 'vue-i18n';
import { createPinia } from 'pinia';
import appPlugin from './plugins/app';
import { initEnv } from './env';
import { applyTheme, readTheme } from './ui/theme';

import App from './App.vue';
import router from '@/router/index';
import messages from '@/i18n/index';

applyTheme(readTheme());

// Tauri path/os APIs are async: fill env before anything reads it. Skipped in a plain browser.
if ('__TAURI_INTERNALS__' in window)
	await initEnv();

const i18n = createI18n({
	fallbackLocale: 'en-US',
	globalInjection: true,
	legacy: false,
	locale: (() => { const saved = localStorage.getItem('lang'); const value = saved?.startsWith('__q_strn|') ? saved.slice(9) : saved; return value === 'fr-FR' ? value : 'en-US'; })(),
	messages
});
const pinia = createPinia();
const app = createApp(App);

app.use(i18n);
app.use(pinia);
app.use(router);
app.use(appPlugin);
try {
	app.mount('#main-app');
} finally {
	// Outside Tauri (plain browser dev) there is no window API; skip.
	if ('__TAURI_INTERNALS__' in window) {
		const main = Window.getCurrent();
		const splash = await Window.getByLabel('splash');
		await main.show();
		await splash?.close();
	}
}
