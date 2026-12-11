import type { Module } from '@/app/core/flow/types';

/** The colour variable (ui/tokens.css) of the nodes of each module. */
export const COLOR: Record<Module, string> = { zone: '--kind-trg', cutscene: '--kind-cut', advancement: '--kind-adv', sound: '--kind-mus', flow: '--kind-adv', player: '--kind-rec', raw: '--kind-utl', map: '--accent' };
