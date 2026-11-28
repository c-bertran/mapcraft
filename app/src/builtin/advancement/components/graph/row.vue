<template>
	<div :class="backgroundSelected">
		<template v-if="$props.root">
			<graph-line
				type="root"
				:expanded="$props.toggle"
				@selected="toggleSelected"
			/>
		</template>
		<template v-else>
			<graph-line
				v-for="n in graphLine"
				:key="n"
				:type="n"
				:expanded="$props.toggle"
				@selected="toggleSelected"
			/>
		</template>
		<div
			:class="treeElement" role="button" tabindex="0"
			@click="isSelected" @keydown.enter.prevent="isSelected" @keydown.space.prevent="isSelected"
		>
			<div>
				<span class="pl-2 pr-2">
					<template v-if="$props.advancement.data.utility === true">
						<span class="utility-badge">
							{{ $capitalize($t('builtin.advancement.tab.display.utility[0]')) }}
						</span>
					</template>
					<template v-else>
						{{ $props.advancement.data.display.title.text }}
					</template>
				</span>
				<div class="block">
					<img :src="getTexture" />
				</div>
			</div>
		</div>
		<div class="column no-wrap justify-evenly pl-2">
			<McButton
				icon="subdirectory_arrow_right" aria-label="subdirectory_arrow_right"
				@click="addChild()"
			/>
			<McButton
				:disabled="root"
				icon="delete" aria-label="delete"
				@click="deleteChild()"
			/>
		</div>
		
	</div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { textureUrl } from '@/app/gameData';
import { McButton } from '@/app/ui';
import GraphLine from './line.vue';

import { line } from './interface';
import { advancement } from '../../model';
import { addChildren, adv, removeChildren, selectedAdvancement } from '../../lib/handleAdv';
import { advancementsList, indexAdv, resetStore, selectedNode } from '../../store';
import { toPublic } from '@/app/plugins/app';

export default defineComponent({
	name: 'GraphRow',
	components: {
        McButton, GraphLine
	},
	props: {
		advancement: {
			type: Object as PropType<advancement>,
			required: true
		},
		toggle: {
			type: Boolean,
			required: true
		},
		root: {
			type: Boolean,
			required: false,
			default: false
		},
		graphLine: {
			type: Array as PropType<line[]>,
			required: false,
			default: () => <line[]>[]
		}
	},
	emits: ['toggle'],
	setup (props, { emit }) {

		const toggleSelected = () => emit('toggle');
		const isSelected = () => selectedNode.value = props.advancement.id;
		const addChild = () => addChildren(advancementsList.value[indexAdv.value].data, props.advancement.id);
		const deleteChild = () => {
			if (selectedNode.value === props.advancement.id) {
				selectedAdvancement.value = {} as adv;
				resetStore();
			}
			removeChildren(advancementsList.value[indexAdv.value].data, props.advancement.id);
		};

		const backgroundSelected = computed(() => selectedNode.value === props.advancement.id ? 'treeRow selected' : 'treeRow');
        const treeElement = computed(() => 'treeElement');
        const getTexture = ref(toPublic('/imgs/minecraft/no_data.png'));
		watch(() => props.advancement.data.display?.icon?.item, (item) => {
			if (item) textureUrl(item).then((u) => { if (u) getTexture.value = u; });
		}, { immediate: true });

		return {
			toggleSelected,
			isSelected,
			addChild,
			deleteChild,

			backgroundSelected,
			treeElement,
			getTexture,
		};
	}
});
</script>

<style scoped>
.treeRow {
	display: flex;
	justify-content: flex-start;
	flex-wrap: nowrap;
	height: 80px;
	width: 100%;
}
.treeRow.selected {
	background-color: var(--bg-selected);
}

.treeElement {
	padding: 0.2em 0;
	width: 250px;
	height: 80px;
}
.treeElement > div {
	display: flex;
	flex-direction: row;
	flex-wrap: nowrap;
	align-items: center;
	justify-content: space-between;
	box-sizing: border-box;
	background-color: rgba(0,0,0,0.05);
	border: rgba(0,0,0,0) 2px solid;
	cursor: pointer;
}
.treeElement.dark-mode > div {
	background-color: rgba(255, 255, 255, 0.05);
}
.treeElement > div:hover {
	border: #0870b2 2px solid;
}
.treeElement > div > .block {
	background-color: #c6c7c6;
	border: 5px inset;
	width: 4.8em;
	height: 4.8em;
	margin: 0.2em;
}
.treeElement > div > .block img {
	width: 4.2em;
	height: 4.2em;
}
</style>
