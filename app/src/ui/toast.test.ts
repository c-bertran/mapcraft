import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToast } from './toast';

describe('toast queue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useToast().items.value = [];
  });
  afterEach(() => vi.useRealTimers());

  it('keeps arrival order', () => {
    const t = useToast();
    t.info('a'); t.error('b'); t.info('c');
    expect(t.items.value.map((i) => i.message)).toEqual(['a', 'b', 'c']);
  });

  it('auto-dismisses info only', () => {
    const t = useToast();
    t.info('a'); t.error('b');
    vi.advanceTimersByTime(5000);
    expect(t.items.value.map((i) => i.message)).toEqual(['b']);
    vi.advanceTimersByTime(60_000);
    expect(t.items.value).toHaveLength(1);
  });

  it('error leaves on dismiss', () => {
    const t = useToast();
    t.dismiss(t.error('b'));
    expect(t.items.value).toHaveLength(0);
  });

  it('runs the action then dismisses', () => {
    const t = useToast();
    const run = vi.fn();
    const id = t.info('deleted', { action: { label: 'Undo', run } });
    t.runAction(id);
    expect(run).toHaveBeenCalledOnce();
    expect(t.items.value).toHaveLength(0);
  });
});
