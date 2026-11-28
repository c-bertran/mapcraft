import { getCurrentWindow, LogicalSize, type PhysicalPosition, type PhysicalSize } from '@tauri-apps/api/window';
import type { Router } from 'vue-router';

let previous: { size: PhysicalSize, position: PhysicalPosition, maximized: boolean, alwaysOnTop: boolean, route: string } | undefined;

export const inCompanion = () => previous !== undefined;

export async function enterCompanion(router: Router): Promise<void> {
	if (previous) return;
	const w = getCurrentWindow();
	const maximized = await w.isMaximized();
	previous = { size: await w.innerSize(), position: await w.outerPosition(), maximized, alwaysOnTop: await w.isAlwaysOnTop(), route: router.currentRoute.value.fullPath };
	try {
		if (maximized) await w.unmaximize(); // a maximized window ignores setSize
		await w.setSize(new LogicalSize(380, 720));
		await w.setAlwaysOnTop(true);
		await router.push('/companion');
	} catch (error) {
		await leaveCompanion(router).catch(console.error);
		throw error;
	}
}

export async function leaveCompanion(router: Router): Promise<void> {
	const p = previous;
	const w = getCurrentWindow();
	await w.setAlwaysOnTop(p?.alwaysOnTop ?? false);
	if (p) {
		await w.setSize(p.size);
		await w.setPosition(p.position);
		if (p.maximized) await w.maximize();
	}
	await router.push(p?.route ?? '/');
	previous = undefined;
}
