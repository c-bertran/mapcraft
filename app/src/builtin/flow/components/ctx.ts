import type { ComputedRef, InjectionKey, Ref } from 'vue';
import type { MapData } from '@/app/core/mapFile';
import type { Flow } from '../graph';

/** What the graph's nodes read from the editor: the map (deeply reactive), the open flow, the selection. */
export interface FlowCtx {
	map: Ref<MapData | undefined>;
	flow: ComputedRef<Flow | undefined>;
	selected: Ref<number | undefined>;
	bad: ComputedRef<Set<number>>; // ids of the nodes with an error
	openMenu: (node: number, port: string, e: MouseEvent) => void;
}
export const CTX: InjectionKey<FlowCtx> = Symbol('flow-ctx');
