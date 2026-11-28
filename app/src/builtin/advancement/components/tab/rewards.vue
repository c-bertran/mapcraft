<template>
	<div class="column">
		<McInput
			:model-value="selectedAdvancement.child.data.rewards.experience" @update:model-value="selectedAdvancement.child.data.rewards.experience = Number($event)"
			class="p-2"
			type="number"
			:min="0"
			:label="$capitalize($t('builtin.advancement.tab.rewards.experience'))"
		/>
		<div class="p-2 mb-2">
			<div class="row justify-center mb-2">
				<span class="text-h6 text-weight-regular">{{ $capitalize($t('builtin.advancement.tab.rewards.recipes')) }}</span>
			</div>
			<string-array v-model="selectedAdvancement.child.data.rewards.recipes" />
		</div>
		<div class="p-2">
			<div class="row justify-center mb-2">
				<span class="text-h6 text-weight-regular">{{ $capitalize($t('builtin.advancement.tab.rewards.loot')) }}</span>
			</div>
			<string-array v-model="selectedAdvancement.child.data.rewards.loot" />
		</div>
		<McInput
			:model-value="selectedAdvancement.child.data.rewards.function" @update:model-value="selectedAdvancement.child.data.rewards.function = String($event)"
			class="p-2"
			:label="$capitalize($t('builtin.advancement.tab.rewards.function'))"
		/>
	</div>
</template>

<script lang="ts">
import { McInput } from '@/app/ui';
import { defineComponent, onBeforeMount, watch } from 'vue';
import { selectedAdvancement } from '../../lib/handleAdv';
import type { rewards } from '../../model';
import StringArray from './stringArray.vue';

export default defineComponent({
	name: 'Rewards',
	components: { McInput,
		StringArray
	},
	setup () {
		onBeforeMount(() => {
			if (!selectedAdvancement.value.child.data.rewards)
				selectedAdvancement.value.child.data.rewards = {} as rewards;
			watch(selectedAdvancement.value.child.data.rewards, (newVal, oldVal) => {
				if (newVal.function !== oldVal.function) {
					if (newVal.function && !/^[a-z\d_\-.]+:/m.test(newVal.function))
						selectedAdvancement.value.child.data.rewards.function = `minecraft:${newVal.function}`;
					else
						selectedAdvancement.value.child.data.rewards.function = newVal.function;
				}
			}, { deep: true });
		});

		return {
			selectedAdvancement
		};
	}
});
</script>
