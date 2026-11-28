<template>
	<McTags
		v-model="data.loot_tables"
		:label="$capitalize($t('builtin.advancement.select.loot'))"
	/>
</template>

<script lang="ts">
import { McTags } from '@/app/ui';
import { defineComponent, onBeforeMount, PropType, ref, watch } from 'vue';
interface player_generates_container_loot { loot_tables: string | string[] | null }

export default defineComponent({
	components: { McTags },
	name: 'TabPlayerGeneratesContainerLoot',
	props: {
		modelValue: {
			type: Object as PropType<player_generates_container_loot>,
			required: true
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const data = ref<player_generates_container_loot>({
			loot_tables: props.modelValue.loot_tables == null ? [] : [props.modelValue.loot_tables].flat()
		} as player_generates_container_loot);

		onBeforeMount(() => {
			watch(data, (val) => emit('update:modelValue', val), { deep: true });
		});

		return {
			data
		};
	}
});
</script>
