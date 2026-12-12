<template>
	<div class="adv-insp">
		<McCallout v-for="(p, i) in mine" :key="i" :variant="p.level === 'error' ? 'danger' : 'warn'">{{ $t(`builtin.advancement.main.problem.${p.code}`, p.params ?? {}) }}</McCallout>

		<McSection v-model:open="open.adv" :title="$t('builtin.advancement.main.insp.advancement')" :summary="`${$t(`builtin.advancement.main.kind.${adv.kind}`)} · #${adv.id}`">
			<div class="insp">
				<label>{{ $t('builtin.advancement.main.insp.name') }}</label>
				<McInput :model-value="adv.name" :debounce="300" :error="adv.name ? undefined : '!'" @update:model-value="name($event)" />
				<label>{{ $t('builtin.advancement.main.insp.kind') }}</label>
				<McInput :model-value="$t(`builtin.advancement.main.kind.${adv.kind}`)" readonly />
				<template v-if="p">
					<label>{{ $t('builtin.advancement.main.insp.parent') }}</label>
					<McSelect :model-value="p.parent ?? 0" :options="parents" :aria-label="$t('builtin.advancement.main.insp.parent')" @update:model-value="$emit('reparent', Number($event) || undefined)" />
				</template>
				<label>{{ $t('builtin.advancement.main.insp.id') }}</label>
				<McInput :model-value="adv.id" mono readonly />
			</div>
		</McSection>

		<McSection v-if="p" v-model:open="open.display" :title="$t('builtin.advancement.main.insp.display')" :summary="displaySummary">
			<div class="insp">
				<label>{{ $t('builtin.advancement.main.insp.icon') }}</label>
				<McItemPicker :model-value="p.display.icon" @update:model-value="editP((x) => { x.display.icon = $event; })" />
			</div>
			<TextStyle :model-value="p.display.title" :label="$t('builtin.advancement.main.insp.title')" @update:model-value="editP((x) => { x.display.title = $event; })" />
			<TextStyle :model-value="p.display.description" :label="$t('builtin.advancement.main.insp.description')" @update:model-value="editP((x) => { x.display.description = $event; })" />
			<div class="insp">
				<label>{{ $t('builtin.advancement.main.insp.frame') }}</label>
				<McSegmented :model-value="p.display.frame" :options="frames" :aria-label="$t('builtin.advancement.main.insp.frame')" @update:model-value="editP((x) => { x.display.frame = $event; })" />
				<label>{{ $t('builtin.advancement.main.insp.toast') }}</label>
				<McSwitch :model-value="p.display.show_toast" :aria-label="$t('builtin.advancement.main.insp.toast')" @update:model-value="editP((x) => { x.display.show_toast = $event; })" />
				<label>{{ $t('builtin.advancement.main.insp.chat') }}</label>
				<McSwitch :model-value="p.display.announce_to_chat" :aria-label="$t('builtin.advancement.main.insp.chat')" @update:model-value="editP((x) => { x.display.announce_to_chat = $event; })" />
				<label>{{ $t('builtin.advancement.main.insp.hidden') }}</label>
				<McSwitch :model-value="p.display.hidden" :aria-label="$t('builtin.advancement.main.insp.hidden')" @update:model-value="editP((x) => { x.display.hidden = $event; })" />
			</div>
			<template v-if="p.parent === undefined">
				<div class="insp mt-2">
					<label>{{ $t('builtin.advancement.main.insp.background') }}</label>
					<McSelect :model-value="backgroundChoice" :options="backgrounds" :aria-label="$t('builtin.advancement.main.insp.background')" @update:model-value="background($event as string)" />
					<template v-if="backgroundChoice === FREE">
						<label>{{ $t('builtin.advancement.main.insp.backgroundFree') }}</label>
						<McInput :model-value="p.display.background ?? ''" mono :debounce="300" @update:model-value="editP((x) => { x.display.background = String($event); })" />
					</template>
				</div>
				<div class="adv-hint">{{ $t('builtin.advancement.main.insp.backgroundHint') }}</div>
			</template>
		</McSection>

		<McSection v-model:open="open.criteria" :title="$t('builtin.advancement.main.insp.criteria')" :summary="String(adv.criteria.length)">
			<CriteriaSection :adv="adv" @edit="edit" />
		</McSection>
		<RequirementsSection v-if="adv.criteria.length > 1" :adv="adv" @edit="edit" />

		<McSection v-if="p" v-model:open="open.rewards" :title="$t('builtin.advancement.main.insp.rewards')" :summary="rewardsSummary">
			<div class="insp">
				<label>{{ $t('builtin.advancement.main.insp.experience') }}</label>
				<McInput :model-value="p.rewards?.experience ?? 0" type="number" :min="0" :step="1" :debounce="300" @update:model-value="experience($event)" />
			</div>
			<McTags class="mt-2" :model-value="p.rewards?.recipes ?? []" :label="$t('builtin.advancement.main.insp.recipes')" :placeholder="$t('builtin.advancement.main.insp.recipesHint')" @update:model-value="reward('recipes', $event)" />
			<McTags class="mt-2" :model-value="p.rewards?.loot ?? []" :label="$t('builtin.advancement.main.insp.loot')" :placeholder="$t('builtin.advancement.main.insp.recipesHint')" @update:model-value="reward('loot', $event)" />
			<McInput
				class="mt-2" :model-value="p.rewards?.function ?? ''" mono :debounce="300" :label="$t('builtin.advancement.main.insp.function')" :help="$t('builtin.advancement.main.insp.functionHint')"
				:error="functionOk ? undefined : $t('builtin.advancement.main.insp.functionError')" @update:model-value="fn(String($event))"
			/>
		</McSection>

		<McSection v-model:open="open.events" :title="$t('builtin.advancement.main.insp.events')" :summary="String(listening.length)">
			<div class="adv-event-head">
				<b>{{ $t('builtin.advancement.main.insp.obtained') }}</b>
				<span class="grow" />
				<McButton :size="24" icon="add" :label="$t('builtin.advancement.main.insp.newFlow')" @click="router.push({ path: '/flow', query: { new: 'advancement.done', advancement: String(adv.id) } })" />
			</div>
			<RouterLink v-for="u in listening" :key="`${u.flow.id}-${u.node.id}`" class="adv-use adv-link" :to="{ path: '/flow', query: { f: String(u.flow.id), n: String(u.node.id) } }">
				<span class="adv-dot" />{{ u.flow.name }}
			</RouterLink>
			<div v-if="!listening.length" class="adv-hint">{{ $t('builtin.advancement.main.insp.noFlow') }}</div>
			<div class="adv-event-head mt-2"><b>{{ $t('builtin.advancement.main.insp.usedBy') }}</b></div>
			<RouterLink v-for="u in users" :key="`${u.flow.id}-${u.node.id}`" class="adv-use adv-link" :to="{ path: '/flow', query: { f: String(u.flow.id), n: String(u.node.id) } }">
				<span class="adv-dot" />{{ $t('builtin.advancement.main.insp.flowUse', { flow: u.flow.name, node: nodeLabel(u.node.type) }) }}
			</RouterLink>
			<div v-if="!users.length" class="adv-hint">{{ $t('builtin.advancement.main.insp.nothing') }}</div>
		</McSection>

		<McSection v-model:open="open.json" :title="$t('builtin.advancement.main.insp.json')">
			<template v-if="open.json">
				<template v-if="json">
					<div class="adv-event-head">
						<span class="grow" />
						<McButton :size="24" :icon="copied ? 'check' : 'content_copy'" :label="copied ? $t('builtin.advancement.main.insp.copied') : $t('builtin.advancement.main.insp.copy')" @click="copy" />
					</div>
					<pre class="adv-json">{{ json }}</pre>
				</template>
				<div v-else class="adv-hint">{{ $t('builtin.advancement.main.insp.jsonNone') }}</div>
			</template>
		</McSection>
	</div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { McButton, McCallout, McInput, McItemPicker, McSection, McSegmented, McSelect, McSwitch, McTags } from '@/app/ui';
import type { Advancement, MapData } from '@/app/core/mapFile';
import { generate, problems } from '@/app/core/gen/advancement';
import { BACKGROUNDS, flowsListening, flowsUsing, parentChoices, plainText, type Frame, type Progress } from '../ops';
import CriteriaSection from './criteria/CriteriaSection.vue';
import RequirementsSection from './criteria/RequirementsSection.vue';
import TextStyle from './TextStyle.vue';

// Edits go up as functions applied to the advancement, so the owner saves; nothing here mutates the props.
const props = defineProps<{ adv: Advancement, map: MapData }>();
const emit = defineEmits<{ edit: [fn: (a: Advancement) => void]; reparent: [parent: number | undefined] }>();
const { t, te } = useI18n();
const router = useRouter();
const open = reactive({ adv: true, display: true, criteria: true, rewards: false, events: true, json: false });
const p = computed(() => (props.adv.kind === 'progress' ? props.adv : undefined));
const edit = (fn: (a: Advancement) => void) => emit('edit', fn);
const editP = (fn: (x: Progress) => void) => emit('edit', (a) => { if (a.kind === 'progress') fn(a); });

const mine = computed(() => problems(props.map).filter((x) => x.id === props.adv.id));
const name = (v: string | number) => { const s = String(v); if (s.trim()) edit((a) => { a.name = s; }); };
const parents = computed(() => [{ label: t('builtin.advancement.main.insp.parentNone'), value: 0 }, ...parentChoices(props.map.advancements, props.adv.id).map((a) => ({ label: `${plainText(a.display.title) || a.name} #${a.id}`, value: a.id }))]);

const frames = computed(() => (['task', 'goal', 'challenge'] as Frame[]).map((value) => ({ value, label: t(`builtin.advancement.main.insp.frames.${value}`) })));
const displaySummary = computed(() => {
	const d = p.value?.display;
	return d ? [t(`builtin.advancement.main.insp.frames.${d.frame}`), d.show_toast ? t('builtin.advancement.main.insp.toast').toLowerCase() : '', d.hidden ? t('builtin.advancement.main.insp.hiddenSummary') : ''].filter(Boolean).join(' · ') : '';
});

const FREE = '__free__', NONE = '';
const backgrounds = computed(() => [
	{ label: t('builtin.advancement.main.insp.backgroundNone'), value: NONE },
	...BACKGROUNDS.map((value) => ({ label: value.slice(value.lastIndexOf('/') + 1), value })),
	{ label: t('builtin.advancement.main.insp.backgroundFree'), value: FREE }
]);
const freeMode = ref(false);
watch(() => props.adv.id, () => { freeMode.value = false; });
const backgroundChoice = computed(() => {
	const b = p.value?.display.background;
	return freeMode.value || (b !== undefined && !BACKGROUNDS.includes(b)) ? FREE : (b ?? NONE);
});
function background(v: string) {
	freeMode.value = v === FREE;
	if (v !== FREE) editP((x) => { if (v) x.display.background = v; else delete x.display.background; });
	else editP((x) => { x.display.background ??= ''; });
}

// Empty values are removed, the rewards object with them.
function reward(key: 'experience' | 'recipes' | 'loot' | 'function', value: number | string | string[]) {
	editP((x) => {
		const r: NonNullable<Progress['rewards']> = x.rewards ?? {};
		const empty = value === '' || value === 0 || (Array.isArray(value) && !value.length);
		if (empty) delete r[key];
		else Object.assign(r, { [key]: value });
		if (Object.keys(r).length) x.rewards = r; else delete x.rewards;
	});
}
const experience = (v: string | number) => { const n = Number(v); if (v !== '' && Number.isInteger(n) && n >= 0) reward('experience', n); };
const ID = /^[a-z0-9_.-]+:[a-z0-9_./-]+$/;
const draft = ref('');
const functionOk = computed(() => !draft.value || ID.test(draft.value));
watch(() => props.adv.id, () => { draft.value = ''; });
function fn(v: string) {
	draft.value = v;
	if (!v || ID.test(v)) reward('function', v);
}
const rewardsSummary = computed(() => {
	const r = p.value?.rewards;
	return [r?.experience ? `${r.experience} xp` : '', r?.recipes?.length ? `${r.recipes.length} ${t('builtin.advancement.main.insp.recipes').toLowerCase()}` : '', r?.loot?.length ? `${r.loot.length} ${t('builtin.advancement.main.insp.loot').toLowerCase()}` : '', r?.function ? 'fn' : ''].filter(Boolean).join(' · ');
});

const listening = computed(() => flowsListening(props.map, props.adv.id));
const users = computed(() => flowsUsing(props.map, props.adv.id));
const nodeLabel = (type: string) => (te(`builtin.flow.main.node.${type}`) ? t(`builtin.flow.main.node.${type}`) : type);

// The generated file, only built while the section is open.
const json = computed(() => {
	if (!open.json) return '';
	const raw = generate(props.map).datapack[`data/mapcraft-data/advancement/${props.adv.id}.json`];
	return raw ? JSON.stringify(JSON.parse(raw), null, 2) : '';
});
const copied = ref(false);
async function copy() {
	await navigator.clipboard.writeText(json.value);
	copied.value = true;
	setTimeout(() => { copied.value = false; }, 1500);
}
</script>

<style scoped>
.adv-insp { display: flex; flex-direction: column; min-height: 0; overflow: auto; }
.adv-hint { font-size: 11.5px; color: var(--text-muted); margin-top: 4px; }
.adv-event-head { display: flex; align-items: center; gap: 6px; margin-bottom: 2px; font-size: var(--fs-sm); }
.adv-use { display: flex; align-items: center; gap: 6px; padding: 2px 0; font-size: var(--fs-sm); }
.adv-link { color: var(--text); text-decoration: none; }
.adv-link:hover { color: var(--accent); }
.adv-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--kind-adv); flex: none; }
.adv-json { margin: 0; padding: 6px; background: var(--bg-input); border-radius: var(--r-control); font-size: 11.5px; overflow: auto; max-height: 320px; }
</style>
