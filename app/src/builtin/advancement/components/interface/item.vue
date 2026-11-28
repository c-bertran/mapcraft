<template>
	<div class="column gap-2">
		<block-item v-model="id" :block="false" :label="$capitalize($t('builtin.advancement.interface.item.item'))" />
		<McInput :model-value="tag" @update:model-value="v => tag = String(v)" :label="$capitalize($t('builtin.advancement.interface.common.tag'))" />
		<McInput :model-value="data.nbt" @update:model-value="v => data.nbt = String(v)" :label="$capitalize($t('builtin.advancement.interface.common.nbt'))" />
		<number-range v-model="data.count" :label="$capitalize($t('builtin.advancement.interface.item.count'))" />
		<number-range v-model="data.durability" :label="$capitalize($t('builtin.advancement.interface.item.durability'))" />
		<div>
			<span>{{ $capitalize($t('builtin.advancement.interface.item.potion')) }}</span>
			<potion v-model="data.potion" />
		</div>
		<div class="panel p-2 column items-center">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.item.enchantements')) }}</span>
			<enchantement v-model="data.enchantments" />
		</div>
		<div class="panel p-2 column items-center">
			<span class="text-center">{{ $capitalize($t('builtin.advancement.interface.item.storedEnchantements')) }}</span>
			<enchantement v-model="data.stored_enchantments" />
		</div>
	</div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import { McInput } from '@/app/ui';
import blockItem from '../select/blockItem.vue';
import numberRange from '../type/numberRange.vue';
import potion from '../select/potion.vue';
import enchantement from './enchantement.vue';
import { item } from '../../model';
import { splitIdOrTag } from '../../lib/registry';

// v-model = a 26.x item predicate: { items, count, predicates: { 'minecraft:<component>': ... } }
export default defineComponent({
	name: 'InterfaceItem',
	components: {
		McInput,
		blockItem,
		numberRange,
		potion,
		enchantement
	},
	props: {
		modelValue: {
			type: Object as PropType<item | null>,
			required: false,
			default: () => ({})
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const split = splitIdOrTag(props.modelValue?.items);
		const id = ref<string | null>(split.id);
		const tag = ref<string>(split.tag);
		const p = props.modelValue?.predicates;
		const data = ref({
			count: props.modelValue?.count ?? null,
			durability: p?.['minecraft:damage']?.durability ?? null,
			nbt: p?.['minecraft:custom_data'] ?? null,
			potion: p?.['minecraft:potion_contents'] ?? null,
			enchantments: p?.['minecraft:enchantments'] ?? [],
			stored_enchantments: p?.['minecraft:stored_enchantments'] ?? []
		});

		watch([id, tag, data], () => emit('update:modelValue', {
			items: tag.value ? `#${tag.value}` : id.value,
			count: data.value.count,
			predicates: {
				'minecraft:damage': { durability: data.value.durability },
				'minecraft:custom_data': data.value.nbt,
				'minecraft:potion_contents': data.value.potion,
				'minecraft:enchantments': data.value.enchantments,
				'minecraft:stored_enchantments': data.value.stored_enchantments
			}
		}), { deep: true });

		return { id, tag, data };
	}
});
</script>
