export type Theme = 'system' | 'light' | 'dark';

const key = 'mapcraft-theme';

export function readTheme(): Theme {
	try {
		const value = localStorage.getItem(key);
		return value === 'light' || value === 'dark' ? value : 'system';
	} catch {
		return 'system';
	}
}

export function applyTheme(theme: Theme): void {
	const classes = document.documentElement.classList;
	classes.remove('t-light', 't-dark');
	if (theme !== 'system') classes.add(`t-${theme}`);
}

export function setTheme(theme: Theme): void {
	applyTheme(theme);
	try { localStorage.setItem(key, theme); } catch { /* The choice still applies for this session. */ }
}
