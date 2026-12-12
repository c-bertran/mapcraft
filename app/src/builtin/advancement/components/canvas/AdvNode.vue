<template>
	<div class="an" :class="{ sel: data.selected, drop: data.drop }" :title="plainText(data.adv.display.title)">
		<Handle type="target" :position="Position.Left" class="an-h" />
		<img v-if="frame" class="an-frame" :src="frame" alt="">
		<span v-else class="an-frame an-css" :class="data.adv.display.frame" />
		<img v-if="icon" class="an-icon" :src="icon" alt="">
		<Handle type="source" :position="Position.Right" class="an-h" />
	</div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core';
import { plainText, type Progress } from '../../ops';
import { FRAME_SPRITE } from './paths';
import { useItem, useSprite } from './sprites';

// The game's frame sprite (26px) with the item icon at the vanilla offset (5, 5).
const props = defineProps<{ data: { adv: Progress, selected: boolean, drop: boolean } }>();
const frame = useSprite(() => FRAME_SPRITE(props.data.adv.display.frame ?? 'task'));
const icon = useItem(() => props.data.adv.display.icon);
</script>

<style scoped>
.an { position: relative; width: 26px; height: 26px; border-radius: 4px; cursor: grab; user-select: none; }
.an.sel { outline: 2px solid var(--focus); outline-offset: 2px; }
.an.drop { outline: 2px dashed var(--success); outline-offset: 3px; }
.an-frame { position: absolute; inset: 0; width: 26px; height: 26px; image-rendering: pixelated; }
.an-css { box-sizing: border-box; border: 3px solid #8a8a8a; background: #3a3a3a; }
.an-css.goal { border-color: #d4a017; border-radius: 6px; }
.an-css.challenge { border-color: #a24bd6; border-radius: 2px; transform: rotate(0); }
.an-icon { position: absolute; left: 5px; top: 5px; width: 16px; height: 16px; image-rendering: pixelated; pointer-events: none; }
.an :deep(.an-h) { opacity: 0; pointer-events: none; width: 1px; height: 1px; min-width: 0; }
</style>
