import type { ComputedRef, InjectionKey, Ref } from 'vue';
import type { MapData } from '@/app/core/mapFile';
import type { Flow } from '../graph';

export interface FlowCtx {
	map: Ref<MapData | undefined>;
	flow: ComputedRef<Flow | undefined>;
	selected: Ref<number | undefined>;
	bad: ComputedRef<Set<number>>;
	openMenu: (node: number, port: string, e: MouseEvent) => void;
}
export const CTX: InjectionKey<FlowCtx> = Symbol('flow-ctx');
