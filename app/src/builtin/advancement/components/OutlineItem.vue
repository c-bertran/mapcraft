<template>
	<li>
		<button type="button" class="adv-o" :class="{ on: node.adv.id === selected }" @click="$emit('select', node.adv.id)">
			{{ plainText(node.adv.display.title) || node.adv.name }} <small class="mono">#{{ node.adv.id }}</small>
		</button>
		<ul v-if="node.children.length">
			<OutlineItem v-for="c in node.children" :key="c.adv.id" :node="c" :selected="selected" @select="$emit('select', $event)" />
		</ul>
	</li>
</template>

<script setup lang="ts">
import { plainText, type TabNode } from '../ops';

defineProps<{ node: TabNode, selected: number }>();
defineEmits<{ select: [id: number] }>();
</script>

<style scoped>
ul { list-style: none; padding-left: 18px; margin: 0; }
.adv-o { background: none; border: 0; color: var(--text); cursor: pointer; padding: 2px 6px; border-radius: var(--r-control); font-size: var(--fs-sm); }
.adv-o:hover { background: var(--bg-hover, transparent); }
.adv-o.on { color: var(--accent); font-weight: 600; }
</style>
