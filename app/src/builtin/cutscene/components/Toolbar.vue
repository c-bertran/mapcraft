<template><div class="toolbar"><button @click="$emit('play')">{{ $t(playing ? 'builtin.cutscene.seq.pause' : 'builtin.cutscene.seq.play') }} <kbd>Space</kbd></button><button @click="$emit('copy')">{{ $t('builtin.cutscene.seq.playGame') }}</button><span class="spacer"/><button @click="setZoom(zoom / 1.25)">−</button><span>{{ Math.round(zoom) }} px/s</span><button @click="setZoom(zoom * 1.25)">+</button></div></template>
<script setup lang="ts">
import { clamp } from '../timeline';
defineProps<{playing:boolean,zoom:number}>();
const emit = defineEmits<{play:[],copy:[],zoom:[value:number]}>();
function setZoom(value:number){emit('zoom',clamp(value,20,300));}
</script>
<style scoped>.toolbar{display:flex;gap:8px;align-items:center;padding:6px;border-bottom:1px solid var(--border)} .spacer{flex:1} kbd{opacity:.6}</style>
