<template><div class="form"><label>{{ $t('builtin.cutscene.seq.time') }} <input v-model.number="keyValue.t" type="number" min="0" step="0.05" /> <small>{{ Math.round(keyValue.t*20) }} ticks</small></label><label v-for="axis in axes" :key="axis">{{ axis.toUpperCase() }} <input v-model.number="keyValue[axis]" type="number" step="0.1" /></label><label>{{ $t('builtin.cutscene.seq.transition') }} <select v-model="keyValue.transition"><option v-for="v in transitions" :key="v" :value="v">{{ v }}</option></select></label><label v-if="'cut' in keyValue"><input v-model="keyValue.cut" type="checkbox" /> {{ $t('builtin.cutscene.seq.cut') }}</label><button @click="$emit('arm')">{{ $t(armed ? 'builtin.cutscene.seq.armed' : 'builtin.cutscene.seq.takePosition') }}</button></div></template>
<script setup lang="ts">
import type { Key, CameraKey } from '../interface';
defineProps<{keyValue:Key|CameraKey,armed:boolean}>();defineEmits<{arm:[]}>();
const axes=['x','y','z','rx','ry'] as const;const transitions=['linear','ease','ease_in','ease_out','ease_in_out'] as const;
</script>
<style scoped>.form{display:grid;gap:8px}.form label{display:grid;gap:3px}input,select{width:100%}input[type=checkbox]{width:auto}</style>


