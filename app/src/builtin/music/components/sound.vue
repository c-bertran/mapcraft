<template>
	<div class="panel">
		<div class="row no-wrap justify-around items-center">
			<div class="upload-drop-zone" @dragover.prevent @drop.prevent>
				<McIcon name="upload" :size="18" />
				<input
					ref="uploadSound" type="file" accept="audio/ogg"
					:aria-label="$capitalize($t('builtin.music.sounds.add'))"
					@change="uploadNewSound"
					@drop="dropNewSound"
				/>
			</div>
			<McButton
				variant="danger" icon="delete" :label="$capitalize($t('builtin.music.general.delete'))"
				@click="deleteSound"
			/>
		</div>
		<div>
			<audio
				ref="audioPlayer"
				class="audio-player"
				controls
				preload="auto"
				:src="src"
			>
			</audio>
		</div>
		<div>
			<hr />
			<div class="row justify-around">
				<McSwitch
					v-model="$props.sound.preload"
					:label="$capitalize($t('builtin.music.sounds.preload'))"
					left-label
					:disabled="!$props.sound.name.length"
				/>
				<McSwitch
					v-model="$props.sound.stream"
					:label="$capitalize($t('builtin.music.sounds.stream'))"
					left-label
					:disabled="!$props.sound.name.length"
				/>
			</div>
			<hr class="mb-2" />
			<span class="text-body2">{{ $capitalize($t('builtin.music.sounds.type')) }}</span>
			<McSelect
				v-model="$props.sound.type"
				:options="['file', 'event']"
				class="pb-2"
				:disabled="!$props.sound.name.length"
			/>
			<span class="text-body2">{{ $capitalize($t('builtin.music.sounds.attenuation')) }}</span>
			<McSlider
				:model-value="$props.sound.attenuation_distance ?? 16" @update:model-value="v => $props.sound.attenuation_distance = v"
				:min="0" :max="32" :step="1"
				:disabled="!$props.sound.name.length"
			/>
			<hr class="mb-2" />
			<span class="text-body2">{{ $capitalize($t('builtin.music.sounds.pitch')) }}</span>
			<McSlider
				:model-value="$props.sound.pitch ?? 1" @update:model-value="v => $props.sound.pitch = v"
				:min="0" :max="2" :step="0.05"
				:disabled="!$props.sound.name.length"
			/>
			<hr class="mb-2" />
			<span class="text-body2">{{ $capitalize($t('builtin.music.sounds.volume')) }}</span>
			<McSlider
				:model-value="$props.sound.volume ?? 1" @update:model-value="v => $props.sound.volume = v"
				:min="0" :max="2" :step="0.05"
				:disabled="!$props.sound.name.length"
			/>
			<hr class="mb-2" />
			<span class="text-body2">{{ $capitalize($t('builtin.music.sounds.weight')) }}</span>
			<McSlider
				:model-value="$props.sound.weight ?? 1" @update:model-value="v => $props.sound.weight = v"
				:min="0" :max="2" :step="0.05"
				:disabled="!$props.sound.name.length"
			/>
		</div>
	</div>
</template>

<script lang="ts">
import { McIcon, McButton, McSwitch, McSelect, McSlider } from '@/app/ui';
import { defineComponent, onBeforeUnmount, PropType, ref, watch } from 'vue';
import { sounds } from '../interface';
import { addSoundFile, removeSoundFile, soundUrl } from '../lib/files';

export default defineComponent({
	name: 'Sound',
	components: { McIcon, McButton, McSwitch, McSelect, McSlider },
	props: {
		mapDir: {
			type: String,
			required: true
		},
		category: {
			type: String,
			required: true
		},
		id: {
			type: Number,
			required: true
		},
		index: {
			type: Number,
			required: true
		},
		selectedSound: {
			type: String,
			required: true
		},
		sound: {
			type: Object as PropType<sounds>,
			required: true
		}
	},
	emits: ['change-audio', 'delete-sound', 'set-stream', 'set-duration'],
	setup (props, { emit }) {
		const audioPlayer = ref<HTMLAudioElement | null>(null);
		const src = ref<string | undefined>(undefined);

		const revoke = () => src.value && URL.revokeObjectURL(src.value);
		watch(() => props.sound.name, async (name) => {
			revoke();
			src.value = await soundUrl(props.mapDir, name);
		}, { immediate: true });
		onBeforeUnmount(revoke);

		const copySound = async (files?: FileList | null) => {
			if (!files?.length) return;
			try {
				const old = props.sound.name;
				const { name, duration } = await addSoundFile(props.mapDir, props.selectedSound, files[0]);
				if (old && old !== name) await removeSoundFile(props.mapDir, old);
				emit('change-audio', name);
				emit('set-duration', duration);
				if (duration > 4.0)
					emit('set-stream');
			} catch (e) {
				console.error(e);
			}
		};

		const uploadNewSound = (e: Event) => copySound((e.target as HTMLInputElement).files);

		const dropNewSound = (e: DragEvent) => copySound(e.dataTransfer?.files);

		const deleteSound = () => {
			removeSoundFile(props.mapDir, props.sound.name)
				.then(() => emit('delete-sound'))
				.catch((e) => console.error(e));
		};

		return {
			audioPlayer,
			src,

			uploadNewSound,
			dropNewSound,
			deleteSound
		};
	}
});
</script>

<style scoped>
.audio-player {
	width: 100%;
}
.upload-drop-zone {
	position: relative;
	padding: 1em;
	width: 50%;
	border: 2px dashed rgba(100, 100, 100, .8);
	cursor: pointer;
	text-align: center;
	color: rgba(100, 100, 100, .8);
}
.upload-drop-zone:hover {
	border: 2px dashed var(--accent);
	color: var(--accent);
}
.upload-drop-zone > input {
	position: absolute;
	cursor: pointer;
	left: 0;
	top: 0;
	width: 100%;
	height: 100%;
  opacity: 0;
}
</style>
