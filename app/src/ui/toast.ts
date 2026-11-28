import { ref } from 'vue';

export interface ToastAction { label: string, run: () => void }
export interface ToastItem { id: number, kind: 'info' | 'error', message: string, action?: ToastAction }
export interface ToastOptions { action?: ToastAction }

/** Toast queue, oldest first. `info` auto-dismisses after `ttl` ms, `error` stays until dismissed. */
export function createToasts(ttl = 5000) {
  const items = ref<ToastItem[]>([]);
  let next = 0;
  const dismiss = (id: number): void => { items.value = items.value.filter((t) => t.id !== id); };
  const add = (kind: ToastItem['kind'], message: string, opts?: ToastOptions): number => {
    const id = ++next;
    items.value.push({ id, kind, message, action: opts?.action });
    if (kind === 'info') setTimeout(() => dismiss(id), ttl);
    return id;
  };
  return {
    items,
    info: (message: string, opts?: ToastOptions) => add('info', message, opts),
    error: (message: string, opts?: ToastOptions) => add('error', message, opts),
    dismiss,
    /** Runs the action of a toast, then dismisses it. */
    runAction(id: number): void {
      items.value.find((t) => t.id === id)?.action?.run();
      dismiss(id);
    }
  };
}

let shared: ReturnType<typeof createToasts> | undefined;
/** The app-wide queue rendered by McToastHost. */
export const useToast = () => (shared ??= createToasts());
