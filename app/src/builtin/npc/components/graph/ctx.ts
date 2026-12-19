import type { ComputedRef, InjectionKey, Ref } from 'vue';
import type { Npc } from '../../logic';

interface DlgCtx {
	npc: ComputedRef<Npc | undefined>;
	selected: Ref<string | undefined>;
}
export const CTX: InjectionKey<DlgCtx> = Symbol('npc-dialogue');
