import { effectScope, nextTick, type Ref } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import NumberRange from './numberRange.vue';

vi.mock('quasar', () => ({ QInput: {}, QToggle: {} }));
vi.mock('vue', async (original) => ({
	...await original<typeof import('vue')>(), useSSRContext: () => ({ modules: new Set() }),
}));

function setup(modelValue: number | { min?: number; max?: number } | null) {
	const scope = effectScope();
	const emit = vi.fn();
	const fields = scope.run(() => NumberRange.setup!({ modelValue } as never, { emit } as never)) as unknown as {
		minVal: Ref<number | '' | null>; maxVal: Ref<number | '' | null>; toggle: Ref<boolean>;
	};
	return { ...fields, emit, stop: () => scope.stop() };
}

describe('advancement number constraints', () => {
	it('keeps unset values empty and allows an exact zero', async () => {
		const field = setup(null);
		expect(field.minVal.value).toBeNull();
		expect(field.emit).not.toHaveBeenCalled();
		field.minVal.value = 0;
		await nextTick();
		expect(field.emit).toHaveBeenLastCalledWith('update:modelValue', 0);
		field.minVal.value = '';
		await nextTick();
		expect(field.emit).toHaveBeenLastCalledWith('update:modelValue', null);
		field.stop();
	});
	it('restores a saved maximum-only range and emits range mode changes', async () => {
		const field = setup({ max: 5 });
		expect(field.toggle.value).toBe(true);
		expect(field.minVal.value).toBeNull();
		field.maxVal.value = 0;
		await nextTick();
		expect(field.emit).toHaveBeenLastCalledWith('update:modelValue', { max: 0 });
		field.toggle.value = false;
		await nextTick();
		expect(field.emit).toHaveBeenLastCalledWith('update:modelValue', null);
		field.stop();
	});
});
