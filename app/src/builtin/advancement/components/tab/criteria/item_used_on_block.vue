<template>
	<q-list bordered class="q-mt-sm">
		<q-expansion-item
			expand-separator
			icon="category"
			:label="$capitalize($t('builtin.advancement.interface.item.item'))"
			class="q-ma-xs"
		>
			<interface-item v-model="data.item" />
		</q-expansion-item>
		<q-expansion-item
			expand-separator
			icon="location_on"
			:label="$capitalize($t('builtin.advancement.trigger.location'))"
			class="q-ma-xs"
		>
			<interface-biome v-model="data.location" />
		</q-expansion-item>
	</q-list>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import InterfaceBiome from '../../interface/biome.vue';
import InterfaceItem from '../../interface/item.vue';
import type { biome, entity, item } from '../../../model';

interface LootCondition {
	type: string;
	terms?: LootCondition[];
	predicate?: biome | item;
	blocks?: string;
	state?: Record<string, string>;
}
export interface conditions { location?: LootCondition; player?: entity | null }

function hasPredicate(value: unknown): boolean {
	if (value === null || value === undefined || value === '') return false;
	return typeof value === 'object' ? Object.values(value).some(hasPredicate) : true;
}

export default defineComponent({
	name: 'TabItemUsedOnBlock',
	components: {
		InterfaceBiome,
		InterfaceItem
	},
	props: {
		modelValue: {
			type: Object as PropType<conditions>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const original = props.modelValue.location;
		const terms = original?.type === 'minecraft:all_of' ? original.terms ?? [] : original ? [original] : [];
		const locationTerm = terms.find((term) => term.type === 'minecraft:location_check');
		const blockTerm = locationTerm ? undefined : terms.find((term) => term.type === 'minecraft:match_block');
		const itemTerm = terms.find((term) => term.type === 'minecraft:match_tool');
		const data = ref<{ location: biome | null; item: item | null }>({
			location: locationTerm?.predicate as biome ?? (blockTerm ? { block: { blocks: blockTerm.blocks, state: blockTerm.state } } as biome : null),
			item: itemTerm?.predicate as item ?? null
		});

		watch(data, (value) => {
			// Keep conditions the form does not edit, including the player's predicate.
			const updated: LootCondition[] = terms.filter((term) => term !== locationTerm && term !== blockTerm && term !== itemTerm);
			if (hasPredicate(value.location)) updated.push({ ...locationTerm, type: 'minecraft:location_check', predicate: value.location! });
			if (hasPredicate(value.item)) updated.push({ ...itemTerm, type: 'minecraft:match_tool', predicate: value.item! });
			emit('update:modelValue', {
				...props.modelValue,
				location: updated.length ? { type: 'minecraft:all_of', terms: updated } : undefined
			});
		}, { deep: true });

		return {
			data
		};
	}
});
</script>
