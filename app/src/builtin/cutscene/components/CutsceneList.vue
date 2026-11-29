<template><aside class="list"><h3>{{ $t('builtin.cutscene.list.title') }}</h3><form @submit.prevent="create"><input ref="input" v-model="name" :placeholder="$t('builtin.cutscene.list.addName')" /><button type="submit">+</button></form><div v-for="item in items" :key="item.id" class="entry" :class="{selected:item.id === selected}"><button class="pick" @click="$emit('select', item.id)">{{ item.name }} <small>#{{ item.id }}</small></button><button :aria-label="$t('builtin.cutscene.seq.delete')" @click="$emit('delete', item.id)">×</button></div></aside></template>
<script setup lang="ts">
import { ref, watch } from 'vue';
import type { Cutscene } from '../interface';
const props=defineProps<{ items: Cutscene[], selected?: number, createRequest:number }>();
const emit = defineEmits<{ select:[id:number], create:[name:string], delete:[id:number] }>();
const name = ref(''); const input = ref<HTMLInputElement>(); watch(() => props.createRequest, () => input.value?.focus());
function create() { if (name.value.trim()) { emit('create', name.value); name.value = ''; } }
</script>
<style scoped>
.list{padding:12px;overflow:auto;height:100%} h3{text-transform:capitalize} form,.entry{display:flex} input{min-width:0;width:100%} button{cursor:pointer} .entry{margin-top:5px}.pick{flex:1;text-align:left;overflow:hidden}.selected{background:var(--bg-panel)} small{opacity:.6}
</style>

