<template>
	<div class="tags" ref="tags">
		<template
			v-for="el of $props.list"
			:key="el.id"
		>
			<div
				v-show="!$props.search || !$props.search.length || el.tag.includes($props.search)"
				:id="el.id"
				class="row"
			>
				<span class="id">
					{{ el.tag }}
				</span>
				<div class="row elements">
					<template v-for="item in el.els" :key="item.name">
						<a
							v-if="item.type === 'tags'"
							class="element tag"
							:href="item.tag"
							@click="toTag"
						>
							{{ item.name }}
						</a>
						<button v-else type="button" class="element" :title="repUnderscore(item.name)"
							:aria-label="repUnderscore(item.name)" @click="copyToClipboard($t, item.name)">
						<img v-if="item.type === 'entity'"
							:src="genPath(item, item.type)" alt=""
							loading="lazy"
							@error="$imgErr"
						/>
						<LazyItemTexture v-else :id="item.name" :class="item.type === 'items' ? 'pixelated' : ''" />
						</button>
					</template>
				</div>
				<hr />
			</div>
		</template>
	</div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref } from 'vue';
import { toPublic } from '@/app/plugins/app';
import { copyToClipboard, repUnderscore } from './lib';
import LazyItemTexture from './LazyItemTexture.vue';
import type { tabsType, tags, tagEl } from './lib';

export default defineComponent({
	name: 'Tags',
	components: { LazyItemTexture },
	props: {
		list: {
			type: Array as PropType<tags[]>,
			required: true
		},
		search: {
			type: String as PropType<string | null>,
			required: false,
			default: null
		}
	},
	setup () {
		const tags = ref<HTMLDivElement | null>(null);
		const genPath = (el: tagEl, type: tabsType) => {
			switch (type) {
			case 'blocks':
			case 'items':
				return toPublic('/imgs/minecraft/no_data.png');
			case 'entity':
				return toPublic(`/imgs/minecraft/entity/${el.name.replace('minecraft:', '')}.webp`);
			}
		};

		const toTag = (e: MouseEvent) => {
			e.preventDefault();
			e.stopImmediatePropagation();
			tags.value
				?.querySelector((e.target as HTMLLinkElement).getAttribute('href') ?? '#nope')
				?.scrollIntoView(true);
		};

		return {
			tags,
			copyToClipboard,
			repUnderscore,
			genPath,
			toTag
		};
	}
});
</script>

<style scoped>
.tags .id {
	width: 25%;
	word-break: break-all;
	display: inline-flex;
  justify-content: left;
  align-items: center;
  flex-wrap: nowrap;
}
.tags .elements {
	width: 75%;
}
.tags .element {
	border: 0;
	background-color: rgba(0,0,0,0.1);
	margin: .1em;
	width: 4em;
	min-height: 4em;
	display: inline-flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: center;
	cursor: pointer;
}
.tags .element.tag {
	width: fit-content;
	padding-left: .5em;
	padding-right: .5em
}

.tags img {
	width: 100%;
	height: inherit;
}
.tags a {
	hyphens: auto;
	overflow: hidden;
}
.tags hr {
	width: -webkit-fill-available;
}
.pixelated {
	padding: .3em;
	image-rendering: pixelated;
	image-rendering: -moz-crisp-edges;
	image-rendering: crisp-edges;
}
</style>
