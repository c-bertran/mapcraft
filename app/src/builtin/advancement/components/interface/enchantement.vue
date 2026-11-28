<template>
	<div class="p-4 row items-start gap-4">
		<div
			class="panel"
			v-for="(el, i) in enchantementsArray"
			:key="String(i)"
			style="width: 100%; max-width: 250px"
		>
			<div class="row justify-end p-0">
				<McButton
					variant="ghost" icon="clear" aria-label="Remove"
					class="m-2"
					@click="removeEnchantement(i)"
				/>
			</div>
			<div class="column justify-center items-center p-0">
				<McSelect
					:model-value="el.enchantments || null" @update:model-value="v => el.enchantments = String(v)"
					:options="enchantementList"
					:label="$capitalize($t('builtin.advancement.interface.common.enchantement'))"
					class="p-2"
				/>
				<number-range
					v-model="el.levels"
					:min="1"
					:max="255"
					:label="$capitalize($t('builtin.advancement.interface.entityPlayer.level'))"
					class="p-2"
				/>
			</div>
		</div>
		<div class="panel" style="width: 100%; max-width: 250px">
			<div class="row p-2">
				<McButton
					variant="primary" icon="add" aria-label="Add"
					style="width: 100%"
					@click="addEnchantement"
				/>
			</div>
		</div>
	</div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import { McButton, McSelect } from '@/app/ui';
import { enchantement } from '../../model';
import { registry } from '../../lib/registry';
import numberRange from '../type/numberRange.vue';

// Emits the 26.x enchantments predicate list: [{ enchantments: <id>, levels: <int | {min, max}> }]
export default defineComponent({
	name: 'InterfaceEnchantement',
	components: {
		McButton, McSelect, numberRange
	},
	props: {
		modelValue: {
			type: Array as PropType<enchantement[] | null>,
			required: false,
			default: () => []
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const enchantementList = registry('enchantment');
		const enchantementsArray = ref<enchantement[]>(props.modelValue ?? []);
		const addEnchantement = () => enchantementsArray.value.push({ levels: { min: 1 }, enchantments: '' } as enchantement);
		const removeEnchantement = (i: number) => enchantementsArray.value.splice(i, 1);

		watch(enchantementsArray, (after) => emit('update:modelValue', after), { deep: true });

		return {
			enchantementList,
			enchantementsArray,
			addEnchantement,
			removeEnchantement
		};
	}
});
</script>
