<template>
 <McSection
  :title="$capitalize($t('builtin.advancement.interface.entityPlayer.player'))"
 >
  <interface-entity :model-value="modelValue.player" @update:model-value="$emit('update:modelValue', { ...modelValue, player: $event })" />
 </McSection>
 <item-used-on-block :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)" />
</template>

<script lang="ts">
import { McSection } from '@/app/ui';
import { defineComponent, type PropType } from 'vue';
import InterfaceEntity from '../../interface/entityPlayer.vue';
import ItemUsedOnBlock, { type conditions } from './item_used_on_block.vue';

export default defineComponent({
 name: 'TabAllayDropItemOnBlock',
 components: {
		McSection, InterfaceEntity, ItemUsedOnBlock },
 props: { modelValue: { type: Object as PropType<conditions>, required: true } },
 emits: ['update:modelValue']
});
</script>
