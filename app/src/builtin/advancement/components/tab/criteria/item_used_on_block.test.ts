import { effectScope, nextTick } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import * as vue from 'vue';
import { parse } from 'vue/compiler-sfc';
import ts from 'typescript';
import source from './item_used_on_block.vue?raw';

// Exercise the component's actual script without compiling its template.
const script = parse(source).descriptor.script!.content.replace(/^import .* from .*;$/gm, '');
const compiled = ts.transpileModule(script, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const module = { exports: {} as any };
new Function('exports', 'defineComponent', 'ref', 'watch', 'InterfaceBiome', 'InterfaceItem', 'McSection', compiled)(
 module.exports, vue.defineComponent, vue.ref, vue.watch, {}, {}, {}
);
const ItemUsedOnBlock = module.exports.default;

describe('location criterion editor', () => {
 it('reads match_block and retains player and unrelated loot conditions when editing', async () => {
  const modelValue = {
   player: { 'minecraft:entity_type': 'minecraft:player' },
   location: { type: 'minecraft:all_of', terms: [
    { type: 'minecraft:match_block', blocks: 'minecraft:dried_ghast', state: { waterlogged: 'true' } },
    { type: 'minecraft:match_tool', predicate: { items: 'minecraft:stick' } },
    { type: 'minecraft:random_chance', chance: 0.5 }
   ] }
  };
  const scope = effectScope();
  const emit = vi.fn();
  try {
   const { data } = scope.run(() => (ItemUsedOnBlock as any).setup({ modelValue }, { emit }));
   expect(data.value.location.block.state).toEqual({ waterlogged: 'true' });
   data.value.item = { items: 'minecraft:torch' };
   await nextTick();
   expect(emit.mock.lastCall).toEqual(['update:modelValue', {
    player: modelValue.player,
    location: { type: 'minecraft:all_of', terms: [
     { type: 'minecraft:random_chance', chance: 0.5 },
     { type: 'minecraft:location_check', predicate: { block: { blocks: 'minecraft:dried_ghast', state: { waterlogged: 'true' } } } },
     { type: 'minecraft:match_tool', predicate: { items: 'minecraft:torch' } }
    ] }
   }]);
   expect(modelValue.location.terms[1].predicate).toEqual({ items: 'minecraft:stick' });
  } finally { scope.stop(); }
 });

 it('omits recursively empty predicates but keeps zero and false constraints', async () => {
  const scope = effectScope();
  const emit = vi.fn();
  try {
   const { data } = scope.run(() => (ItemUsedOnBlock as any).setup({ modelValue: {} }, { emit }));
   data.value.location = { position: { x: null }, block: { blocks: '' } };
   data.value.item = { predicates: {} };
   await nextTick();
   expect(emit.mock.lastCall).toEqual(['update:modelValue', { location: undefined }]);
   data.value.location = { smokey: false, position: { x: 0 } };
   await nextTick();
   expect(emit.mock.lastCall?.[1].location.terms).toEqual([
    { type: 'minecraft:location_check', predicate: { smokey: false, position: { x: 0 } } }
   ]);
  } finally { scope.stop(); }
 });
});
