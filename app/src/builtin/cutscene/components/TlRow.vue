<template>
	<div class="tl-row" :class="{ 'tl-group': group }">
		<div v-if="group" class="tl-name">
			<span>{{ group }}</span>
			<span><slot name="add" /></span>
		</div>
		<component
			:is="pick ? 'button' : 'div'"
			v-else-if="sub !== undefined"
			:type="pick ? 'button' : undefined"
			class="tl-name"
			:class="[['', 'tl-sub', 'tl-sub2'][sub], { on, 'tl-static': !pick }]"
			:style="{ '--c': color }"
			@click="$emit('pick')"
		>
			<slot name="name" />
		</component>
		<div class="tl-lane">
			<div v-if="!group" class="tl-after" />
			<slot />
		</div>
	</div>
</template>

<script setup lang="ts">
defineProps<{ group?: string, sub?: 0 | 1 | 2, pick?: boolean, on?: boolean, color?: string }>();
defineEmits<{ pick: [] }>();
</script>
