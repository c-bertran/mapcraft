<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { McButton, McCallout, McInput, McItemPicker, McSection, McSegmented, McSelect, McSwitch, McTags } from '@/app/ui';
import type { Advancement, MapData } from '@/app/core/mapFile';
import { advPath, generate, problems } from '@/app/core/gen/advancement';
import { BACKGROUNDS, flowsListening, flowsUsing, parentChoices, plainText, type Progress } from '../ops';
import CriteriaSection from './criteria/CriteriaSection.vue';
import RequirementsSection from './criteria/RequirementsSection.vue';
import TextStyle from './TextStyle.vue';

const props = defineProps<{ adv: Advancement, map: MapData }>();
const emit = defineEmits<{ edit: [fn: (a: Advancement) => void]; reparent: [parent: number | undefined] }>();
const { t, te } = useI18n();
const router = useRouter();
const i = (key: string, params: Record<string, unknown> = {}) => t(`builtin.advancement.main.insp.${key}`, params);
const kind = computed(() => t(`builtin.advancement.main.kind.${props.adv.kind}`));
const open = reactive({ adv: true, display: true, criteria: true, rewards: false, events: true, json: false });
const p = computed(() => (props.adv.kind === 'progress' ? props.adv : undefined));
const edit = (fn: (a: Advancement) => void) => emit('edit', fn);
const editP = (fn: (x: Progress) => void) => emit('edit', (a) => {
	if (a.kind === 'progress') fn(a);
});

const mine = computed(() => problems(props.map).filter((x) => x.id === props.adv.id));
const parents = computed(() => [
	{ label: i('parentNone'), value: 0 },
	...parentChoices(props.map.advancements, props.adv.id).map((a) => ({ label: `${plainText(a.display.title) || a.name} #${a.id}`, value: a.id }))
]);
const frames = computed(() => (['task', 'goal', 'challenge'] as const).map((value) => ({ value, label: i(`frames.${value}`) })));
const toggles = [['show_toast', 'toast'], ['announce_to_chat', 'chat'], ['hidden', 'hidden']] as const;
const displaySummary = computed(() => {
	const d = p.value?.display;
	return d ? [i(`frames.${d.frame}`), d.show_toast ? i('toast').toLowerCase() : '', d.hidden ? i('hiddenSummary') : ''].filter(Boolean).join(' · ') : '';
});

function rename(v: string | number) {
	const name = String(v);
	if (name.trim()) edit((a) => { a.name = name; });
}

const FREE = '__free__';
const backgrounds = computed(() => [
	{ label: i('backgroundNone'), value: '' },
	...BACKGROUNDS.map((value) => ({ label: value.slice(value.lastIndexOf('/') + 1), value })),
	{ label: i('backgroundFree'), value: FREE }
]);
const freeMode = ref(false);
watch(() => props.adv.id, () => { freeMode.value = false; });
const backgroundChoice = computed(() => {
	const b = p.value?.display.background;
	return freeMode.value || (b !== undefined && !BACKGROUNDS.includes(b)) ? FREE : (b ?? '');
});

function setBackground(v: string) {
	freeMode.value = v === FREE;
	editP((x) => {
		if (v === FREE) x.display.background ??= '';
		else if (v) x.display.background = v;
		else delete x.display.background;
	});
}

// Empty values are removed, the rewards object with them.
function reward(key: 'experience' | 'recipes' | 'loot' | 'function', value: number | string | string[]) {
	editP((x) => {
		const r: NonNullable<Progress['rewards']> = x.rewards ?? {};
		if (value === '' || value === 0 || (Array.isArray(value) && !value.length)) delete r[key];
		else Object.assign(r, { [key]: value });
		if (Object.keys(r).length) x.rewards = r;
		else delete x.rewards;
	});
}

function experience(v: string | number) {
	const n = Number(v);
	if (v !== '' && Number.isInteger(n) && n >= 0) reward('experience', n);
}

const ID = /^[a-z0-9_.-]+:[a-z0-9_./-]+$/;
const draft = ref('');
const functionOk = computed(() => !draft.value || ID.test(draft.value));
watch(() => props.adv.id, () => { draft.value = ''; });

function setFunction(v: string) {
	draft.value = v;
	if (!v || ID.test(v)) reward('function', v);
}

const rewardsSummary = computed(() => {
	const r = p.value?.rewards;
	return [
		r?.experience ? `${r.experience} xp` : '',
		r?.recipes?.length ? `${r.recipes.length} ${i('recipes').toLowerCase()}` : '',
		r?.loot?.length ? `${r.loot.length} ${i('loot').toLowerCase()}` : '',
		r?.function ? 'fn' : ''
	].filter(Boolean).join(' · ');
});

const listening = computed(() => flowsListening(props.map, props.adv.id));
const users = computed(() => flowsUsing(props.map, props.adv.id));
const nodeLabel = (type: string) => (te(`builtin.flow.main.node.${type}`) ? t(`builtin.flow.main.node.${type}`) : type);
const flowLink = (u: { flow: { id: number }, node: { id: number } }) => ({ path: '/flow', query: { f: String(u.flow.id), n: String(u.node.id) } });

const json = computed(() => {
	if (!open.json) return '';
	const raw = generate(props.map).datapack[advPath(props.adv)];
	return raw ? JSON.stringify(JSON.parse(raw), null, 2) : '';
});
const copied = ref(false);

async function copy() {
	await navigator.clipboard.writeText(json.value);
	copied.value = true;
	setTimeout(() => { copied.value = false; }, 1500);
}
</script>
<template>
	<div class="ed-insp">
		<McCallout v-for="(x, n) in mine" :key="n" :variant="x.level === 'error' ? 'danger' : 'warn'">{{ $t(`builtin.advancement.main.problem.${x.code}`, x.params ?? {}) }}</McCallout>

		<McSection v-model:open="open.adv" :title="i('advancement')" :summary="`${kind} · #${adv.id}`">
			<div class="insp">
				<label>{{ i('name') }}</label>
				<McInput :model-value="adv.name" :debounce="300" :error="adv.name ? undefined : '!'" @update:model-value="rename" />
				<label>{{ i('kind') }}</label>
				<McInput :model-value="kind" readonly />
				<template v-if="p?.override">
					<label>{{ i('vanilla') }}</label>
					<McInput :model-value="p.override.id" mono readonly />
					<label>{{ i('parent') }}</label>
					<McInput :model-value="p.override.parent ?? i('parentNone')" mono readonly />
				</template>
				<template v-else-if="p">
					<label>{{ i('parent') }}</label>
					<McSelect :model-value="p.parent ?? 0" :options="parents" :aria-label="i('parent')" @update:model-value="$emit('reparent', Number($event) || undefined)" />
				</template>
				<label>{{ i('id') }}</label>
				<McInput :model-value="adv.id" mono readonly />
			</div>
		</McSection>

		<McSection v-if="p" v-model:open="open.display" :title="i('display')" :summary="displaySummary">
			<div class="insp">
				<label>{{ i('icon') }}</label>
				<McItemPicker :model-value="p.display.icon" @update:model-value="editP((x) => { x.display.icon = $event; })" />
			</div>
			<TextStyle :model-value="p.display.title" :label="i('title')" @update:model-value="editP((x) => { x.display.title = $event; })" />
			<TextStyle :model-value="p.display.description" :label="i('description')" @update:model-value="editP((x) => { x.display.description = $event; })" />
			<div class="insp">
				<label>{{ i('frame') }}</label>
				<McSegmented :model-value="p.display.frame" :options="frames" :aria-label="i('frame')" @update:model-value="editP((x) => { x.display.frame = $event; })" />
				<template v-for="[field, name] in toggles" :key="field">
					<label>{{ i(name) }}</label>
					<McSwitch :model-value="p.display[field]" :aria-label="i(name)" @update:model-value="editP((x) => { x.display[field] = $event; })" />
				</template>
			</div>
			<template v-if="p.parent === undefined && !p.override?.parent">
				<div class="insp mt-2">
					<label>{{ i('background') }}</label>
					<McSelect :model-value="backgroundChoice" :options="backgrounds" :aria-label="i('background')" @update:model-value="setBackground($event as string)" />
					<template v-if="backgroundChoice === FREE">
						<label>{{ i('backgroundFree') }}</label>
						<McInput :model-value="p.display.background ?? ''" mono :debounce="300" @update:model-value="editP((x) => { x.display.background = String($event); })" />
					</template>
				</div>
				<div class="ed-hint">{{ i('backgroundHint') }}</div>
			</template>
		</McSection>

		<McSection v-model:open="open.criteria" :title="i('criteria')" :summary="String(adv.criteria.length)">
			<CriteriaSection :adv="adv" @edit="edit" />
		</McSection>
		<RequirementsSection v-if="adv.criteria.length > 1" :adv="adv" @edit="edit" />

		<McSection v-if="p" v-model:open="open.rewards" :title="i('rewards')" :summary="rewardsSummary">
			<div class="insp">
				<label>{{ i('experience') }}</label>
				<McInput :model-value="p.rewards?.experience ?? 0" type="number" :min="0" :step="1" :debounce="300" @update:model-value="experience($event)" />
			</div>
			<McTags class="mt-2" :model-value="p.rewards?.recipes ?? []" :label="i('recipes')" :placeholder="i('recipesHint')" @update:model-value="reward('recipes', $event)" />
			<McTags class="mt-2" :model-value="p.rewards?.loot ?? []" :label="i('loot')" :placeholder="i('recipesHint')" @update:model-value="reward('loot', $event)" />
			<McInput
				class="mt-2" :model-value="p.rewards?.function ?? ''" mono :debounce="300" :label="i('function')" :help="i('functionHint')"
				:error="functionOk ? undefined : i('functionError')" @update:model-value="setFunction(String($event))"
			/>
		</McSection>

		<McSection v-model:open="open.events" :title="i('events')" :summary="String(listening.length)">
			<div class="row no-wrap items-center gap-1">
				<b>{{ i('obtained') }}</b>
				<span class="grow" />
				<McButton :size="24" icon="add" :label="i('newFlow')" @click="router.push({ path: '/flow', query: { new: 'advancement.done', advancement: String(adv.id) } })" />
			</div>
			<RouterLink v-for="u in listening" :key="`${u.flow.id}-${u.node.id}`" class="ed-link row items-center gap-1" :to="flowLink(u)">
				<span class="ed-dot" />{{ u.flow.name }}
			</RouterLink>
			<div v-if="!listening.length" class="ed-hint">{{ i('noFlow') }}</div>
			<div class="mt-2"><b>{{ i('usedBy') }}</b></div>
			<RouterLink v-for="u in users" :key="`${u.flow.id}-${u.node.id}`" class="ed-link row items-center gap-1" :to="flowLink(u)">
				<span class="ed-dot" />{{ i('flowUse', { flow: u.flow.name, node: nodeLabel(u.node.type) }) }}
			</RouterLink>
			<div v-if="!users.length" class="ed-hint">{{ i('nothing') }}</div>
		</McSection>

		<McSection v-model:open="open.json" :title="i('json')">
			<template v-if="open.json">
				<template v-if="json">
					<div class="row justify-end">
						<McButton :size="24" :icon="copied ? 'check' : 'content_copy'" :label="copied ? i('copied') : i('copy')" @click="copy" />
					</div>
					<pre class="json">{{ json }}</pre>
				</template>
				<div v-else class="ed-hint">{{ i('jsonNone') }}</div>
			</template>
		</McSection>
	</div>
</template>

<style scoped>
.ed-dot { --c: var(--kind-adv); }
.json { margin: 0; padding: 6px; background: var(--bg-input); border-radius: var(--r-control); font-size: 11.5px; overflow: auto; max-height: 320px; }
</style>
