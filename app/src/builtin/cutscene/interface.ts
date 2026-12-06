import type { ComputedRef, InjectionKey } from 'vue';
import type { MapData } from '@/app/core/mapFile';
// The map's sounds, provided by main.vue: voice lines and the sound picker read them.
export const SOUNDS: InjectionKey<ComputedRef<MapData['sounds'] | undefined>> = Symbol('sounds');
export type Cutscene = MapData['cutscenes'][number];
export type Actor = Cutscene['actors'][number];
export type Event = Cutscene['events'][number];
export type Dialogue = NonNullable<Cutscene['dialogue']>[number];
export type SceneSound = NonNullable<Cutscene["sounds"]>[number];
export type State = NonNullable<Actor['states']>[number];
export type Face = NonNullable<Actor['face']>;
export type FaceKey = Face['keys'][number];
export type Rig = NonNullable<MapData['rigs']>[number];
export type RigPart = Rig['parts'][number];
export type Bone = NonNullable<Actor['bones']>[number];
export type Key = Actor['keys'][number];
export type CameraKey = Cutscene['camera']['keys'][number];
export type Selection = { kind: 'options' } | { kind: 'camera' } | { kind: 'key', key: Key | CameraKey, actor?: Actor } | { kind: 'actor', actor: Actor } | { kind: 'state', state: State, actor: Actor } | { kind: 'face', actor: Actor } | { kind: 'faceKey', key: FaceKey, actor: Actor } | { kind: 'bone', bone: Bone, actor: Actor } | { kind: 'event', event: Event } | { kind: 'dialogue', dialogue: Dialogue } | { kind: 'sound', sound: SceneSound } | { kind: 'fixed', fixed: 'start' | 'during' | 'end_hook' };
