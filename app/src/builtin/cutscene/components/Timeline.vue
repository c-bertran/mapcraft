<template>
	<div class="tl" :style="{ '--pps': `${zoom}px` }" @wheel="wheel">
		<div class="tl-inner" :style="{ '--w': `${width}px`, '--end': `${x(duration)}px` }">
			<div class="tl-row tl-ruler">
				<div class="tl-name tl-clock">{{ fmt(time) }} s · tick {{ Math.round(time * 20) }}</div>
				<div class="tl-lane" @pointerdown="scrub">
					<div class="tl-after" />
					<div v-for="mark in ruler" :key="mark.t" class="tl-tick" :class="{ major: mark.major }" :style="{ left: `${x(mark.t)}px` }"><span v-if="mark.major">{{ mark.t }}s</span></div>
				</div>
			</div>

			<TlRow>
				<template #name>
					<button type="button" class="tl-name" :class="{ on: selection.kind === 'camera' }" :style="{ '--c': CAMERA_COLOR }" @click="$emit('select', { kind: 'camera' })">
						<span class="tl-dot" /><McIcon name="videocam" />{{ s('camera') }}
					</button>
				</template>
				<template v-for="(key, i) in cameraKeys" :key="i">
					<div v-if="i && !key.cut" class="tl-seg" :style="{ left: `${x(cameraKeys[i - 1].t)}px`, width: `${x(key.t - cameraKeys[i - 1].t)}px`, '--c': CAMERA_COLOR }" />
					<div v-if="key.cut" class="tl-cut" :style="{ left: `${x(key.t)}px` }"><i>{{ s('cutMark') }}</i></div>
					<TlKey
						:left="x(key.t)" :color="CAMERA_COLOR" :sel="is('key', key)" :aria-label="`${s('camera')} · ${s('key')} ${i + 1}`"
						@pointerdown.stop="drag($event, key, cutscene.camera.keys, { kind: 'key', key })"
					/>
				</template>
			</TlRow>

			<TlRow :group="s('actors')">
				<template #add><IconBtn icon="add" :label="s('addActor')" @click="$emit('addActor')" /></template>
			</TlRow>
			<template v-for="(actor, a) in cutscene.actors" :key="actor.id">
				<TlRow>
					<template #name>
						<button type="button" class="tl-name tl-sub" :class="{ on: is('actor', actor) }" :style="{ '--c': actorColor(a) }" @click="$emit('select', { kind: 'actor', actor })">
							<span class="tl-dot" /><span class="tl-text">{{ actor.name }}</span><small>{{ actor.entity.replace('minecraft:', '') }}</small>
						</button>
					</template>
					<div class="tl-bar" :class="{ dflt: actor.from === undefined && actor.to === undefined }" :style="{ ...bar(actor.from ?? 0, actor.to), '--c': actorColor(a) }" />
					<template v-for="(key, i) in actor.keys" :key="i">
						<div v-if="i" class="tl-seg" :style="{ left: `${x(actor.keys[i - 1].t)}px`, width: `${x(key.t - actor.keys[i - 1].t)}px`, '--c': actorColor(a) }" />
						<TlKey
							:left="x(key.t)" :color="actorColor(a)" :sel="is('key', key)" :aria-label="`${actor.name} · ${s('key')} ${i + 1}`"
							@pointerdown.stop="drag($event, key, actor.keys, { kind: 'key', key, actor })"
						/>
					</template>
				</TlRow>
				<TlRow>
					<template #name>
						<div class="tl-name tl-sub2 tl-static" :style="{ '--c': actorColor(a) }">
							<span class="tl-text">{{ s('states') }}</span>
							<IconBtn icon="add" :label="s('addState')" @click="$emit('addState', actor)" />
						</div>
					</template>
					<TlKey
						v-for="(state, i) in actor.states ?? []" :key="i"
						:left="x(state.t)" :color="actorColor(a)" :sel="is('state', state)" :aria-label="`${actor.name} · ${s('state')} ${i + 1}`"
						@pointerdown.stop="drag($event, state, actor.states, { kind: 'state', state, actor })"
					/>
				</TlRow>
				<TlRow v-if="actor.entity === 'minecraft:item_display' || actor.rig !== undefined">
					<template #name>
						<button type="button" class="tl-name tl-sub2" :class="{ on: is('face', actor) }" :style="{ '--c': actorColor(a) }" @click="$emit('select', { kind: 'face', actor })">
							<span class="tl-text">{{ s('face') }}</span>
							<IconBtn icon="add" :label="s('addFaceKey')" @click.stop="$emit('addFaceKey', actor)" />
						</button>
					</template>
					<div v-for="line in lipLines(actor)" :key="line.id" class="tl-bar tl-lips" :style="{ left: `${x(line.t)}px`, width: `${x(line.duration)}px`, '--c': actorColor(a) }">{{ s('lipsBar') }}</div>
					<TlKey
						v-for="(key, i) in actor.face?.keys ?? []" :key="i"
						:left="x(key.t)" :color="actorColor(a)" :sel="is('faceKey', key)" :aria-label="`${actor.name} · ${s('faceKey')} ${i + 1}`"
						@pointerdown.stop="drag($event, key, actor.face?.keys, { kind: 'faceKey', key, actor })"
					/>
				</TlRow>
				<TlRow v-if="actor.rig !== undefined">
					<template #name>
						<div class="tl-name tl-sub2 tl-static" :style="{ '--c': actorColor(a) }">
							<span class="tl-text">{{ s('bones') }}</span>
							<IconBtn icon="add" :label="s('addBone')" @click="$emit('addBone', actor)" />
						</div>
					</template>
					<TlKey
						v-for="(bone, i) in actor.bones ?? []" :key="i" :title="bone.part"
						:left="x(bone.t)" :color="actorColor(a)" :sel="is('bone', bone)" :aria-label="`${actor.name} · ${s('bone')} ${bone.part}`"
						@pointerdown.stop="drag($event, bone, actor.bones, { kind: 'bone', bone, actor })"
					/>
				</TlRow>
			</template>

			<TlRow :group="s('events')">
				<template #add>
					<IconBtn icon="flag" :label="s('addEvent')" @click="$emit('addEvent', false)" />
					<IconBtn icon="repeat" :label="s('addSpan')" @click="$emit('addEvent', true)" />
				</template>
			</TlRow>
			<TlRow class="tl-tall">
				<template #name><div class="tl-name tl-sub tl-static"><McIcon name="flag" />{{ s('instants') }}</div></template>
				<button
					v-for="entry in flags" :key="entry.label.id" type="button" class="tl-flag" :style="{ left: `${x(entry.label.t)}px` }"
					:class="{ flip: entry.label.flip, fixed: !!entry.label.fixed, sel: entry.label.fixed ? is('fixed', entry.label.fixed) : is('event', entry.label.event), low: entry.line === 1 }"
					@pointerdown.stop="entry.label.event ? drag($event, entry.label.event, undefined, { kind: 'event', event: entry.label.event }) : $emit('select', { kind: 'fixed', fixed: entry.label.fixed! })"
				><b /><span>{{ entry.label.name }}</span></button>
			</TlRow>
			<TlRow>
				<template #name>
					<button type="button" class="tl-name tl-sub" :class="{ on: is('fixed', 'during') }" @click="$emit('select', { kind: 'fixed', fixed: 'during' })">
						<McIcon name="repeat" /><span class="tl-mono">during</span>
					</button>
				</template>
				<button type="button" class="tl-bar tl-ev" :class="{ sel: is('fixed', 'during') }" :style="{ ...bar(0, 'end'), '--c': EVENT_COLOR }" @click="$emit('select', { kind: 'fixed', fixed: 'during' })">
					{{ s('everyTick') }} · 0 → {{ s('endLabel') }}
				</button>
			</TlRow>
			<TlRow v-for="event in spans" :key="event.id">
				<template #name>
					<button type="button" class="tl-name tl-sub" :class="{ on: is('event', event) }" @click="$emit('select', { kind: 'event', event })">
						<McIcon name="repeat" /><span class="tl-text">{{ event.name }}</span>
					</button>
				</template>
				<button
					type="button" class="tl-bar tl-ev" :class="{ sel: is('event', event) }" :style="{ ...bar(event.t, event.to), '--c': EVENT_COLOR }"
					@pointerdown.stop="drag($event, event, undefined, { kind: 'event', event })"
				>{{ s('everyTick') }} · {{ fmt(event.t) }} → {{ event.to === 'end' ? s('endLabel') : `${fmt(event.to ?? 0)} s` }}</button>
			</TlRow>

			<TlRow :group="s('dialogue')">
				<template #add><IconBtn icon="add" :label="s('addDialogue')" @click="$emit('addDialogue')" /></template>
			</TlRow>
			<TlRow v-for="line in cutscene.dialogue ?? []" :key="line.id">
				<template #name>
					<button type="button" class="tl-name tl-sub" :class="{ on: is('dialogue', line) }" @click="$emit('select', { kind: 'dialogue', dialogue: line })">
						<McIcon name="chat" />
						<span class="tl-text"><McIcon v-if="line.voice" name="mic" />{{ shown(line).speaker ? `${shown(line).speaker}: ` : '' }}{{ shown(line).text }}</span>
					</button>
				</template>
				<div
					class="tl-bar tl-ev" :class="{ sel: is('dialogue', line) }" :style="{ left: `${x(line.t)}px`, width: `${x(shown(line).duration)}px`, '--c': DIALOGUE_COLOR }"
					@pointerdown.stop="drag($event, line, undefined, { kind: 'dialogue', dialogue: line })"
				>{{ shown(line).text }}<i v-if="!line.voice" class="tl-grip" @pointerdown.stop="resize($event, line)" /></div>
			</TlRow>

			<TlRow :group="s('sounds')">
				<template #add><IconBtn icon="add" :label="s('addSound')" @click="$emit('addSound')" /></template>
			</TlRow>
			<TlRow v-for="sound in cutscene.sounds ?? []" :key="sound.id">
				<template #name>
					<button type="button" class="tl-name tl-sub" :class="{ on: is('sound', sound) }" @click="$emit('select', { kind: 'sound', sound })">
						<McIcon name="volume_up" /><span class="tl-text">{{ sound.sound }}</span>
					</button>
				</template>
				<button
					type="button" class="tl-flag" :class="{ sel: is('sound', sound) }" :style="{ left: `${x(sound.t)}px`, top: '3px', bottom: '3px', color: SOUND_COLOR }"
					@pointerdown.stop="drag($event, sound, undefined, { kind: 'sound', sound })"
				><McIcon name="volume_up" /></button>
			</TlRow>

			<div class="tl-playhead" :style="{ left: `calc(var(--nw) + ${x(time)}px)` }" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { resolveDialogue } from '@/app/core/gen/sound';
import { McIcon } from '@/app/ui';
import { SOUNDS, useSeq, type Actor, type Cutscene, type Dialogue, type Event, type Fixed, type Selection } from '../interface';
import { CAMERA_COLOR, DIALOGUE_COLOR, EVENT_COLOR, SOUND_COLOR, actorColor, clamp, fmt, rulerStep, snapToTick, stackLabels } from '../timeline';
import IconBtn from './IconBtn.vue';
import TlKey from './TlKey.vue';
import TlRow from './TlRow.vue';

const props = defineProps<{ cutscene: Cutscene, time: number, zoom: number, selection: Selection }>();
const emit = defineEmits<{ time: [value: number], select: [value: Selection], addActor: [], addState: [actor: Actor], addFaceKey: [actor: Actor], addBone: [actor: Actor], addEvent: [span: boolean], addDialogue: [], addSound: [], zoom: [value: number] }>();
const s = useSeq();
const sounds = inject(SOUNDS);

const x = (t: number) => t * props.zoom;
const duration = computed(() => Math.max(0, ...props.cutscene.camera.keys.map((k) => k.t)));
const width = computed(() => Math.ceil(Math.max(duration.value + 3, 14)) * props.zoom);
const cameraKeys = computed(() => [...props.cutscene.camera.keys].sort((a, b) => a.t - b.t));
const spans = computed(() => props.cutscene.events.filter((e) => e.to !== undefined));
const shown = (line: Dialogue) => sounds?.value ? resolveDialogue(sounds.value, line) : { ...line, text: line.text ?? '', duration: line.duration ?? 0 };
const lipLines = (actor: Actor) => (props.cutscene.dialogue ?? []).filter((line) => line.actor === actor.id).map(shown);

const bar = (from: number, to: number | 'end' | undefined) => {
	const end = typeof to === 'number' ? to : duration.value;
	return { left: `${x(from)}px`, width: `${x(Math.max(0, end - from))}px` };
};

type Flag = { id: string, t: number, name: string, flip?: boolean, event?: Event, fixed?: Exclude<Fixed, 'during'> };
const flags = computed(() => stackLabels<Flag>([
	{ id: 'start', t: 0, name: 'start', fixed: 'start' },
	...props.cutscene.events.filter((e) => e.to === undefined).map((e) => ({ id: `e${e.id}`, t: e.t, name: e.name, event: e })),
	{ id: 'end', t: duration.value, name: 'end', fixed: 'end_hook', flip: true },
], props.zoom));

const ruler = computed(() => {
	const step = rulerStep(props.zoom);
	const n = Math.floor(width.value / props.zoom / step);
	return Array.from({ length: n + 1 }, (_, i) => {
		const t = Number((i * step).toFixed(2));
		return { t, major: Number.isInteger(t) };
	});
});

function is(kind: Selection['kind'], item: unknown) {
	const sel = props.selection as Record<string, unknown>;
	return sel.kind === kind && sel[{ face: 'actor', faceKey: 'key' }[kind as string] ?? kind] === item;
}

function track(move: (p: PointerEvent) => void, done?: () => void) {
	const end = () => {
		window.removeEventListener('pointermove', move);
		window.removeEventListener('pointerup', end);
		done?.();
	};
	window.addEventListener('pointermove', move);
	window.addEventListener('pointerup', end);
}

function scrub(e: PointerEvent) {
	const left = (e.currentTarget as HTMLElement).getBoundingClientRect().left;
	const update = (p: PointerEvent) => emit('time', clamp(snapToTick((p.clientX - left) / props.zoom), 0, duration.value));
	update(e);
	track(update);
}

function drag(e: PointerEvent, item: { t: number }, list: { t: number }[] | undefined, selection: Selection) {
	emit('select', selection);
	const start = e.clientX;
	const original = item.t;
	track((p) => {
		item.t = clamp(snapToTick(original + (p.clientX - start) / props.zoom), 0, Math.max(duration.value + (list ? 5 : 0), original));
	}, () => list?.sort((a, b) => a.t - b.t));
}

function resize(e: PointerEvent, line: Dialogue) {
	emit('select', { kind: 'dialogue', dialogue: line });
	const start = e.clientX;
	const original = line.duration ?? 0;
	track((p) => {
		line.duration = Math.max(0.05, snapToTick(original + (p.clientX - start) / props.zoom));
	});
}

function wheel(e: WheelEvent) {
	if (!e.ctrlKey) return;
	e.preventDefault();
	emit('zoom', clamp(props.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 20, 300));
}
</script>

<style>
.tl { --nw: 190px; --h: 28px; height: 100%; overflow: auto; background: var(--bg-panel); user-select: none; position: relative; }
.tl-inner { position: relative; min-height: 100%; width: calc(var(--nw) + var(--w)); }
.tl-row { display: flex; height: var(--h); border-bottom: 1px solid var(--border); }
.tl-tall { height: calc(var(--h) * 1.8); }
.tl-name { position: sticky; left: 0; z-index: 3; box-sizing: border-box; width: var(--nw); flex: none; display: flex; align-items: center; gap: 6px; padding: 0 6px 0 10px; background: var(--bg-panel); border: 0; border-right: 1px solid var(--border); color: var(--text); font: inherit; font-size: var(--fs-sm); text-align: left; white-space: nowrap; overflow: hidden; cursor: pointer; }
.tl-name:hover { background: var(--bg-hover); }
.tl-name.on { background: var(--bg-selected); }
.tl-name .ms { font-size: 16px; color: var(--text-muted); }
.tl-name small { color: var(--text-faint); overflow: hidden; text-overflow: ellipsis; }
.tl-static { cursor: default; }
.tl-static:hover { background: var(--bg-panel); }
.tl-sub { padding-left: 22px; }
.tl-sub2 { padding-left: 36px; justify-content: space-between; }
.tl-text { overflow: hidden; text-overflow: ellipsis; }
.tl-mono { font-family: var(--font-mono); }
.tl-dot { width: 8px; height: 8px; border-radius: 2px; background: var(--c); flex: none; }
.tl-group .tl-name { justify-content: space-between; background: var(--bg-sunken); cursor: default; font-size: var(--fs-cap); text-transform: uppercase; letter-spacing: .06em; color: var(--text-muted); }
.tl-group .tl-lane { background: var(--bg-sunken); }
.tl-lane { position: relative; flex: none; width: var(--w); background-image: linear-gradient(to right, var(--border) 1px, transparent 1px); background-size: var(--pps) 100%; }
.tl-ruler { position: sticky; top: 0; z-index: 4; }
.tl-ruler .tl-name { background: var(--bg-sunken); font: var(--fs-cap) var(--font-mono); color: var(--text-muted); cursor: default; }
.tl-ruler .tl-lane { background: var(--bg-sunken); cursor: col-resize; }
.tl-tick { position: absolute; bottom: 0; height: 6px; border-left: 1px solid var(--border-strong); }
.tl-tick.major { height: 100%; }
.tl-tick span { position: absolute; left: 4px; top: 5px; font: var(--fs-cap) var(--font-mono); color: var(--text-muted); }
.tl-after { position: absolute; top: 0; bottom: 0; right: 0; left: var(--end); border-left: 2px dashed var(--text-faint); background: repeating-linear-gradient(135deg, transparent 0 6px, var(--bg-sunken) 6px 12px); pointer-events: none; }
.tl-key { position: absolute; top: 50%; width: 11px; height: 11px; margin: -6px 0 0 -6px; padding: 0; transform: rotate(45deg); background: var(--c); border: 1px solid rgb(0 0 0 / .3); border-radius: 2px; cursor: ew-resize; z-index: 1; }
.tl-key.sel { outline: 2px solid var(--focus); outline-offset: 2px; }
.tl-seg { position: absolute; top: 50%; height: 2px; margin-top: -1px; background: var(--c); opacity: .5; }
.tl-cut { position: absolute; top: 1px; bottom: 1px; border-left: 2px solid var(--danger); }
.tl-cut i { position: absolute; left: 3px; bottom: 0; font: 600 10px var(--font-ui); font-style: normal; color: var(--danger); }
.tl-bar { position: absolute; top: 5px; bottom: 5px; padding: 0 6px; border-radius: 4px; background: color-mix(in srgb, var(--c) 18%, transparent); border: 1px solid color-mix(in srgb, var(--c) 65%, transparent); color: var(--text); font: inherit; font-size: var(--fs-cap); text-align: left; white-space: nowrap; overflow: hidden; }
.tl-lips { pointer-events: none; opacity: .6; display: flex; align-items: center; font-size: 10.5px; }
.tl-bar.dflt { border-style: dashed; }
.tl-ev { cursor: pointer; }
.tl-ev.sel { outline: 2px solid var(--focus); }
.tl-grip { position: absolute; top: 0; bottom: 0; right: 0; width: 6px; cursor: ew-resize; }
.tl-flag { position: absolute; top: 3px; bottom: 52%; display: flex; align-items: center; padding: 0; border: 0; background: none; color: var(--text); font: inherit; cursor: ew-resize; z-index: 1; }
.tl-flag.sel { outline: 2px solid var(--focus); }
.tl-flag.low { top: 52%; bottom: 3px; }
.tl-flag.fixed { cursor: pointer; }
.tl-flag.flip { transform: translateX(-100%); }
.tl-flag b { position: absolute; left: -1px; top: 0; bottom: 0; border-left: 2px solid var(--gold); }
.tl-flag.flip b { left: auto; right: -1px; }
.tl-flag span { margin-left: 3px; padding: 0 5px; border-radius: 3px; font-size: 10.5px; line-height: 1.35; white-space: nowrap; background: color-mix(in srgb, var(--gold) 22%, var(--bg-panel)); border: 1px solid color-mix(in srgb, var(--gold) 60%, transparent); }
.tl-flag.flip span { margin: 0 3px 0 0; }
.tl-flag.fixed span { font-family: var(--font-mono); }
.tl-flag.sel span { outline: 2px solid var(--focus); }
.tl-playhead { position: absolute; top: 0; bottom: 0; width: 0; border-left: 2px solid var(--danger); z-index: 2; pointer-events: none; }
.tl-playhead::before { content: ""; position: absolute; top: 0; left: -7px; border: 6px solid transparent; border-top: 8px solid var(--danger); }
</style>
