<template>
	<McButton variant="ghost" :size="24" :icon="on ? 'stop' : 'play_arrow'" :disabled="!playable" :aria-label="$t(on ? 'builtin.sound.stop' : 'builtin.sound.play')" @click.stop="toggle(mapDir, sound, variant)" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { McButton } from '@/app/ui';
import { playing, toggle } from '../lib/player';
import { mapDir } from '../lib/state';
import type { SoundEvent } from '../lib/model';

// Without `variant`, each click draws a variant by weight, as the game does.
const props = defineProps<{ sound: SoundEvent, variant?: number }>();
const on = computed(() => playing.path === props.sound.path && (props.variant === undefined || playing.variant === props.variant));
const playable = computed(() => (props.variant === undefined ? props.sound.variants : [props.sound.variants[props.variant]]).some((v) => v?.file !== undefined));
</script>
