<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import McField from './McField.vue';
import { addTag, tagList } from './tags';
import McButton from './McButton.vue';
import './form.css';

const props = defineProps<{
  modelValue?: string | string[] | null;
  label?: string;
  help?: string;
  placeholder?: string;
  disabled?: boolean;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>();
const id = useId();
const input = ref('');
const tags = computed(() => tagList(props.modelValue));
function add() {
 const next = addTag(tags.value, input.value);
 if (next !== tags.value) emit('update:modelValue', next);
 input.value = '';
}
function remove(index: number) {
  emit(
    'update:modelValue',
    tags.value.filter((_, i) => i !== index),
  );
}
</script>

<template>
 <McField :label="label" :help="help" :for="id">
  <div class="row items-center gap-1">
   <span v-for="(tag, index) in tags" :key="index" class="tag">
    {{ tag }}
    <McButton
     :size="24"
     variant="ghost"
     icon="close"
     :aria-label="'Remove ' + tag"
     :disabled="disabled"
     @click="remove(index)"
    />
   </span>
  </div>
  <div class="mc-input">
   <input :id="id" v-model="input" :placeholder="placeholder" :disabled="disabled" @keydown.enter.prevent="add" />
   <McButton :size="24" variant="ghost" icon="add" aria-label="Add" :disabled="disabled || !input.trim()" @click="add" />
  </div>
 </McField>
</template>
<style scoped>
.tag {
 display: inline-flex;
 align-items: center;
 border: 1px solid var(--border);
 border-radius: 4px;
 padding-left: var(--s1);
}
</style>
