import { effectScope, nextTick, type Ref } from 'vue';
import * as vue from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { parse } from '@vue/compiler-sfc';
import ts from 'typescript';
import source from './light.vue?raw';

// Exercise the actual component script without compiling Quasar's SSR template.
const script = parse(source).descriptor.script!.content.replace(/^import .* from .*;$/gm, '');
const compiled = ts.transpileModule(script, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const module = { exports: {} as any };
new Function('exports', 'defineComponent', 'ref', 'watch', 'numberRangeType', compiled)(
	module.exports, vue.defineComponent, vue.ref, vue.watch, {}
);

type Range = { min?: number; max?: number };
function setup(modelValue: { light?: number | Range } | null) {
	const scope = effectScope();
	const emit = vi.fn();
	const fields = scope.run(() => module.exports.default.setup({ modelValue }, { emit })) as {
		data: Ref<number | Range | null>;
	};
	return { ...fields, emit, stop: () => scope.stop() };
}

describe('advancement light constraints', () => {
	it('accepts an empty predicate, keeps exact zero, and clears it', async () => {
		const field = setup({});
		try {
			expect(field.data.value).toBeNull();
			expect(field.emit).not.toHaveBeenCalled();
			field.data.value = 0;
			await nextTick();
			expect(field.emit).toHaveBeenLastCalledWith('update:modelValue', { light: 0 });
			field.data.value = null;
			await nextTick();
			expect(field.emit).toHaveBeenLastCalledWith('update:modelValue', null);
		} finally { field.stop(); }
	});
	it('preserves new ranges and switches a saved range to an exact value', async () => {
		const empty = setup(null);
		const saved = setup({ light: { min: 2, max: 8 } });
		try {
			expect(saved.data.value).toEqual({ min: 2, max: 8 });
			empty.data.value = { min: 3, max: 8 };
			saved.data.value = 5;
			await nextTick();
			expect(empty.emit).toHaveBeenLastCalledWith('update:modelValue', { light: { min: 3, max: 8 } });
			expect(saved.emit).toHaveBeenLastCalledWith('update:modelValue', { light: 5 });
		} finally { empty.stop(); saved.stop(); }
	});
});
