<template>
	<div class="column items-start width">
		<McButton
			icon="add" aria-label="add"
			class="max-width"
			@click="addTag"
		/>
		<div
			v-for="(_el, i) in tags"
			:key="i"
			class="row no-wrap full-width justify-between"
		>
			<McInput
				:model-value="tags[i].id" @update:model-value="tags[i].id = String($event)"
				:label="$capitalize($t('builtin.advancement.tab.tags.id'))"
			/>
			<McSwitch
				v-model="tags[i].expected"
				:label="$capitalize($t('builtin.advancement.tab.tags.expected'))"
			/>
			<McButton icon="delete" aria-label="delete" @click="removeTag(i)"/>
		</div>
	</div>
</template>

<script lang="ts">
import { McInput, McSwitch, McButton } from '@/app/ui';
import { defineComponent, PropType, ref, watch, onBeforeMount } from 'vue';
import { tags } from '../../model';

export default defineComponent({
 components: { McInput, McSwitch, McButton },
	name: 'TypeTags',
	props: {
		modelValue: {
			type: Object as PropType<tags[] | null>,
			required: false,
			default: null
		}
	},
	emits: ['update:modelValue'],
	setup (props, { emit }) {
		const tags = ref<tags[]>([]);

		if (props.modelValue)
			tags.value = [ ...props.modelValue];
		const addTag = () => tags.value.push({ id: '', expected: false });
		const removeTag = (i: number) => tags.value.splice(i, 1);
		
		onBeforeMount(() => {
			watch(tags, (after) => {
				if (after)
					emit('update:modelValue', after);
			}, { deep: true });
		});

		return {
			tags,
			addTag,
			removeTag
		};
	}
});
</script>

<style scoped>
.width {
	width: 390px;
}
.max-width {
	width: 100%;
}
</style>
