<template>
	<div class="q-pa-md row items-start q-gutter-md">
		<q-card
			v-for="(el, i) in enchantementsArray"
			:key="String(i)"
			style="width: 100%; max-width: 250px"
		>
			<q-card-section class="row reverse no-padding">
				<q-btn
					flat round color="red"
					icon="clear" size="1em"
					class="q-ma-sm"
					@click="removeEnchantement(i)"
				/>
			</q-card-section>
			<q-card-section class="column justify-center align-center no-padding">
				<q-select
					v-model="el.enchantments"
					:options="enchantementList"
					:label="$capitalize($t('builtin.advancement.interface.common.enchantement'))"
					class="q-pa-sm"
				/>
				<number-range
					v-model="el.levels"
					:min="1"
					:max="255"
					:label="$capitalize($t('builtin.advancement.interface.entityPlayer.level'))"
					class="q-pa-sm"
				/>
			</q-card-section>
		</q-card>
		<q-card style="width: 100%; max-width: 250px">
			<q-card-section class="row q-pa-sm">
				<q-btn
					color="primary" icon="add"
					style="width: 100%"
					@click="addEnchantement"
				/>
			</q-card-section>
		</q-card>
	</div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import { enchantement } from '../../model';
import { registry } from '../../lib/registry';
import numberRange from '../type/numberRange.vue';

// Emits the 26.x enchantments predicate list: [{ enchantments: <id>, levels: <int | {min, max}> }]
export default defineComponent({
	name: 'InterfaceEnchantement',
	components: {
		numberRange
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
