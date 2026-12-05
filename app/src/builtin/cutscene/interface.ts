import type { MapData } from '@/app/core/mapFile';
export type Cutscene = MapData['cutscenes'][number];
export type Actor = Cutscene['actors'][number];
export type Event = Cutscene['events'][number];
export type Dialogue = NonNullable<Cutscene['dialogue']>[number];
export type SceneSound = NonNullable<Cutscene["sounds"]>[number];
export type Key = Actor['keys'][number];
export type CameraKey = Cutscene['camera']['keys'][number];
export type Selection = { kind: 'options' } | { kind: 'camera' } | { kind: 'key', key: Key | CameraKey, actor?: Actor } | { kind: 'actor', actor: Actor } | { kind: 'event', event: Event } | { kind: 'dialogue', dialogue: Dialogue } | { kind: 'sound', sound: SceneSound } | { kind: 'fixed', fixed: 'start' | 'during' | 'end_hook' };
