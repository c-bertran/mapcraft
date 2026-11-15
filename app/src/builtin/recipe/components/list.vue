<template>
	<q-list>
		<template
			v-for="(item, x) in list"
			:key="item.group"
		>
			<template v-if="item.el.length > 0">
				<q-expansion-item :caption="item.group" expand-separator>
					<q-list dense>
						<q-item
							v-for="el in item.el"
							:key="el.name"
							v-ripple
							clickable
							:class="(selected === el.name) ? 'selected' : ''"
							@click="openRecipe(x, el.name)"
						>
							<q-item-section>{{ el.name }}</q-item-section>
						</q-item>
					</q-list>
				</q-expansion-item>
			</template>
		</template>
	</q-list>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';
import { recipeList } from '../store';

export default defineComponent({
	name: 'List',
	emits: ['select'],
	setup (_props, { emit }) {
		const selected = ref<string | null>(null);

		const openRecipe = (_x: number, name: string) => {
			selected.value = name;
			emit('select', { name });
		};

		return {
			list: recipeList,
			selected,
			openRecipe
		};
	}
});
</script>

<style scoped>
.selected {
	color: #fff;
	background-color: var(--q-info);
}
</style>
