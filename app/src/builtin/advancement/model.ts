import { criteria as criteria_1_17_1_19 } from './interfaces/1.17_1.19';
import { criteria as criteria_1_20 } from './interfaces/1.20';

export type textColor = 'black' | 'dark_blue' | 'dark_green' | 'dark_aqua' | 'dark_red' | 'dark_purple' | 'gold' | 'gray' | 'dark_gray' | 'blue' | 'green' | 'aqua' | 'red' | 'light_purple' | 'yellow' | 'white';
export type frameType = 'challenge' | 'goal' | 'task';
export type potionType = 'empty' | 'mundane' | 'thick' | 'awkward' | 'night vision' | 'long night vision' | 'invisibility' | 'long invisibility' | 'leaping' | 'long leaping' | 'strong leaping' | 'fire resistance' | 'long fire resistance' | 'swiftness' | 'long swiftness' | 'strong swiftness' | 'slowness' | 'long slowness' | 'strong slowness' | 'turtle master' | 'long turtle master' | 'strong turtle master';
export type gamemodeType = 'adventure' | 'creative' | 'spectator' | 'survival';
export type dimensionType = 'overworld' | 'the_end' | 'the_nether';
export type statsType = 'minecraft:broken' | 'minecraft:crafted' | 'minecraft:custom' | 'minecraft:dropped' | 'minecraft:killed' | 'minecraft:killed_by' | 'minecraft:mined' | 'minecraft:picked_up' | 'minecraft:used';

//#region Display
export interface titleModel {
	text: string,
	color?: textColor,
	bold?: boolean,
	italic?: boolean,
	obfuscated?: boolean,
	strikethrough?: boolean,
	underlined?: boolean
}

export interface display {
	title: titleModel,
	description: titleModel,
	icon: {
		item: string,
		nbt: string
	},
	frame: frameType,
	show_toast: boolean,
	announce_to_chat: boolean,
	hidden: boolean,
	background?: string
}
//#endregion Display

//#region Type
export interface numberRange {
	min: number,
	max: number
}

export interface recipe {
	[name: string]: boolean
}

export interface state {
	[name: string]: string
}

export interface stats {
	type: statsType | null,
	stat: string | null,
	value: number | numberRange | null
}
//#endregion Type

//#region Interface
// 26.x location predicate. Every predicate below is the game's own JSON, so the editor stores exactly what the generator emits.
export interface biome {
	biomes: string | null,
	block: block | null,
	fluid: fluid | null,
	dimension: dimensionType | null,
	structures: string | null,
	smokey: boolean | null,
	position: {
		x: number | numberRange | null,
		y: number | numberRange | null,
		z: number | numberRange | null
	},
	light: light
}

export interface block {
	blocks: string | null, // id or #tag
	nbt: string | null,
	state: state | null
}

export interface damage {
	dealt: number | numberRange,
	taken: number | numberRange,
	blocked: boolean | null,
	type: type | null,
	source_entity: entity | null
}

export interface distance {
	absolute: number | numberRange,
	horizontal: number | numberRange,
	x: number | numberRange,
	y: number | numberRange,
	z: number | numberRange,
}

export interface effect {
	[name: string]: {
		amplifier: number | numberRange | null,
		duration: number | numberRange | null
	}
}

export interface enchantement {
	levels: number | numberRange,
	enchantments: string,
}

// 26.x entity predicate: keys are the namespaced predicate types (minecraft:entity_type, minecraft:flags, ...)
export interface entity {
	'minecraft:entity_type': string | null,
	'minecraft:nbt': string | null,
	'minecraft:team': string | null,
	'minecraft:flags': {
		is_baby: boolean | null,
		is_on_fire: boolean | null,
		is_sneaking: boolean | null,
		is_sprinting: boolean | null,
		is_swimming: boolean | null
	},
	'minecraft:distance': distance | null,
	'minecraft:effects': effect | null,
	'minecraft:location': biome | null,
	'minecraft:equipment': equipement | null,
	'minecraft:passenger': entity | null,
	'minecraft:vehicle': entity | null,
	'minecraft:targeted_entity': entity | null,
	'minecraft:stepping_on': biome | null,
	'minecraft:type_specific/player': player | null,
	'minecraft:type_specific/lightning': {
		blocks_set_on_fire: number | null,
		entity_struck: entity | null
	}
}

export interface equipement {
	head: item | null,
	chest: item | null,
	legs: item | null,
	feet: item | null,
	mainhand: item | null,
	offhand: item | null
}

export interface fluid {
	fluids: string | null, // id or #tag
	state: state | null
}

export interface ingredient {
	items: string[],
	tag: string | null,
	count: number | numberRange | null,
	durability: number | numberRange | null,
	potion: potionType | null,
	nbt: string | null,
	enchantments: enchantement[] | null
}

export interface item {
	items: string | null, // id or #tag
	count: number | numberRange | null,
	predicates: {
		'minecraft:damage'?: { durability: number | numberRange | null },
		'minecraft:custom_data'?: string | null,
		'minecraft:potion_contents'?: string | null,
		'minecraft:enchantments'?: enchantement[],
		'minecraft:stored_enchantments'?: enchantement[]
	}
}

export interface light {
	light: number | numberRange,
}

export interface player {
	gamemode: gamemodeType[] | null,
	level: number | numberRange | null,
	recipes: recipe | null,
	advancements: state | null,
	stats: stats[],
	looking_at: entity | null
}

export interface slot {
	empty: number | numberRange,
	full: number | numberRange,
	occupied: number | numberRange
}

export interface tags {
	id: string,
	expected: boolean
}

export interface type {
	direct_entity: entity | null,
	source_entity: entity | null,
	tags: { id: string, expected: boolean }[]
}
//#endregion Interface

//#region Json
export interface advancementList {
	id: string;
	name: string;
	path: string;
	data: main
}

export interface rewards {
	recipes?: string[],
	loot?: string[],
	experience?: number,
	function?: string
}

export interface triggers {
	name: string;
	trigger: criteria_1_17_1_19 | criteria_1_20 | null;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	conditions: any
}

export interface insideAdvancement {
	utility?: boolean,
	display: display;
	criteria: triggers[],
	requirements: string[][],
	rewards: rewards
}

export interface advancement {
	id: string;
	data: insideAdvancement,
	children?: advancement[];
}

export interface main {
	id: string;
	name: string;
	background: 'minecraft:textures/gui/advancements/backgrounds/stone.png' | string;
	telemetry?: boolean;
	data: advancement
}
//#endregion Json
