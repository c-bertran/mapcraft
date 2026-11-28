<template>
	<div class="grid">
		<template
			v-for="el of $props.list"
			:key="el.name"
		>
			<button type="button"
				v-show="!$props.search || !$props.search.length || el.name.includes($props.search)"
				:title="repUnderscore(el.name)" :aria-label="repUnderscore(el.name)"
				@click="copyToClipboard($t, el.id)"
			>
				<LazyItemTexture :id="el.id" :class="$props.item ? 'pixelated' : ''" />
			</button>
		</template>
	</div>
</template>

<script lang="ts">
import { PropType, defineComponent } from 'vue';
import { copyToClipboard, repUnderscore } from './lib';
import LazyItemTexture from './LazyItemTexture.vue';
import type { list } from './lib';

export default defineComponent({
	name: 'BlocksItems',
	components: { LazyItemTexture },
	props: {
		list: {
			type: Array as PropType<list[]>,
			required: true
		},
		item: {
			type: Boolean,
			required: false,
			default: false
		},
		search: {
			type: String as PropType<string | null>,
			required: false,
			default: null
		}
	},
	setup () {
		return {
			copyToClipboard,
			repUnderscore
		};
	}
});
</script>

<style scoped>
.grid {
	padding: 0 !important;
	display: flex;
	flex-direction: row;
	flex-wrap: wrap;
	justify-content: center;
	align-items: flex-start;
}
.grid > button {
	border: 0;
	background: transparent;
	height: 3em;
	max-height: 3em;
	width: 3em;
	margin: 0.1rem;
	overflow: hidden;
	cursor: pointer;
}
.grid img {
	width: inherit;
}
.pixelated {
	padding: .3em;
	image-rendering: pixelated;
	image-rendering: -moz-crisp-edges;
	image-rendering: crisp-edges;
}
</style>
