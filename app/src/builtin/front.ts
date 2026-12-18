import { info, list, lang } from './interface';
import { shellModel } from '@/types';

import advancementPack from './advancement/package.json';
import advancementLang from './advancement/lang';

import cutscenePack from './cutscene/package.json';
import cutsceneLang from './cutscene/lang';
import cutsceneShell from './cutscene/shell';

import npcPack from './npc/package.json';
import npcLang from './npc/lang';
import npcShell from './npc/shell';

import soundPack from './sound/package.json';
import soundLang from './sound/lang';

import recipePack from './recipe/package.json';
import recipeLang from './recipe/lang';

import zonePack from './zone/package.json';
import zoneLang from './zone/lang';
import zoneShell from './zone/shell';

import flowPack from './flow/package.json';
import flowLang from './flow/lang';

import utilityPack from './utility/package.json';
import utilityLang from './utility/lang';

export const builtinList: list[] = [];
export const builtinLang: lang[] = [];

const normName = (str: string): string => str.toLowerCase().normalize().replace(/[_*.\s]+/, '_');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function addBuiltin(d: info, lang: Record<string, any>, sh?: shellModel | shellModel[]): void {
	for (const model of [sh ?? []].flat()) model.plugin = d.name;
	builtinList.push({
		name: d.name,
		path: normName(d.name),
		icon: d.icon,
		description: d.description,
		author: d.author,
		keywords: d.keywords,
		shell: sh,
	});
	builtinLang.push({
		pluginName: normName(d.name),
		data: lang,
	});
}

export const getBuiltin = (name: string): list | undefined => builtinList.find((v) => v.name === name);

addBuiltin(advancementPack, advancementLang);
addBuiltin(cutscenePack, cutsceneLang, cutsceneShell);
addBuiltin(npcPack, npcLang, npcShell);
addBuiltin(soundPack, soundLang);
addBuiltin(recipePack, recipeLang);
addBuiltin(zonePack, zoneLang, zoneShell);
addBuiltin(flowPack, flowLang);
addBuiltin(utilityPack, utilityLang);
