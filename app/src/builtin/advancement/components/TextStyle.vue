<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { McButton, McInput } from '@/app/ui';
import { COLORS, cssColor, FLAGS, readText, validColor, writeText, type Flag, type Text, type TextParts } from '../ops';

const props = defineProps<{ modelValue: Text, label: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: Text] }>();
const { t } = useI18n();
const p = (key: string) => t(`builtin.advancement.main.text.${key}`);
const ICONS: Record<Flag, string> = { bold: 'format_bold', italic: 'format_italic', underlined: 'format_underlined', strikethrough: 'format_strikethrough', obfuscated: 'blur_on' };
const parts = computed(() => readText(props.modelValue));
const set = (patch: Partial<TextParts>) => emit('update:modelValue', writeText({ ...parts.value, ...patch }));
const style = computed(() => ({
	color: cssColor(parts.value.color),
	fontWeight: parts.value.bold ? 700 : undefined,
	fontStyle: parts.value.italic ? 'italic' : undefined,
	textDecoration: [parts.value.underlined && 'underline', parts.value.strikethrough && 'line-through'].filter(Boolean).join(' ') || undefined
}));

// An invalid colour is not stored: the field shows the error and the value stays as it was.
function color(c: string) {
	if (validColor(c)) set({ color: c });
}
</script>
<template>
	<div class="column gap-1 mb-2">
		<label class="ed-muted">{{ label }}</label>
		<McInput :model-value="parts.text" :debounce="300" :aria-label="label" @update:model-value="set({ text: String($event) })" />
		<div class="row gap-1">
			<McButton
				v-for="f in FLAGS" :key="f" :size="24" :icon="ICONS[f]" :variant="parts[f] ? 'primary' : 'ghost'"
				:aria-label="p(f)" :title="p(f)" :aria-pressed="!!parts[f]" @click="set({ [f]: !parts[f] })"
			/>
		</div>
		<div class="row gap-1" role="group" :aria-label="p('color')">
			<button
				v-for="(css, name) in COLORS" :key="name" type="button" class="sw" :class="{ on: parts.color === name }"
				:style="{ background: css }" :aria-label="name" :title="name" :aria-pressed="parts.color === name" @click="set({ color: parts.color === name ? '' : name })"
			/>
		</div>
		<McInput
			:model-value="parts.color ?? ''" mono :debounce="300" :placeholder="p('colorHint')" :aria-label="p('color')"
			:error="validColor(parts.color ?? '') ? undefined : p('colorError')" @update:model-value="color(String($event))"
		/>
		<div class="prev" :aria-label="p('preview')">
			<span :class="{ obf: parts.obfuscated }" :style="style">{{ parts.text || '…' }}</span>
		</div>
	</div>
</template>

<style scoped>
.sw { width: 16px; height: 16px; border: 1px solid var(--border); border-radius: 3px; padding: 0; cursor: pointer; }
.sw.on { outline: 2px solid var(--accent); outline-offset: 1px; }
.prev { background: #1e1e1e; border-radius: var(--r-control); padding: 6px 8px; font-family: var(--font-mono, monospace); color: #fff; min-height: 28px; }
.obf { letter-spacing: .12em; filter: blur(.7px); }
</style>
