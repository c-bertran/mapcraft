import { lang as fields } from '../fields/lang';

export default {
	menu: {
		name: 'Advancements'
	},
	main: {
		search: 'Name or number',
		new: 'New',
		newTab: 'Tab',
		newDetector: 'Detector',
		tabs: 'Tabs',
		detectors: 'Detectors',
		noMatch: 'No advancement matches',
		count: '{n} advancements',
		flows: '{n} flows',
		hideVanilla: 'Hide vanilla tabs',
		hideVanillaHint: 'The Minecraft, Nether, End, Adventure and Husbandry tabs disappear from this map.',
		emptyTitle: 'No advancement yet',
		emptyHint: 'A tab is a tree of advancements the player sees. A detector is hidden and turns a game event into a flow event.',
		select: 'Select an advancement to edit it.',
		saveFail: 'Could not save the advancements',
		deleteAction: 'Delete advancement',
		deleted: '{name} deleted',
		undo: 'Undo',
		kind: { progress: 'Progress', detector: 'Detector' },
		create: {
			tab: 'New tab',
			detector: 'New detector',
			name: 'Name',
			trigger: 'Event',
			submit: 'Create',
			cancel: 'Cancel'
		},
		branch: {
			title: 'Delete {name}?',
			text: 'It has {n} advancements below it.',
			deleteBranch: 'Delete the branch',
			lift: 'Lift the children to the parent',
			cancel: 'Cancel'
		},
		detector: {
			when: 'When',
			arrow: '→',
			flows: '{n} flows',
			help: 'A detector is hidden and revoked at once, so it fires again on every matching game event. Limit the flow (once per player, cooldown) for state triggers.'
		},
		canvas: {
			title: 'Tab canvas',
			hint: 'The game-like canvas is coming. For now, the tree of the tab as an outline.',
			empty: 'Nothing here.'
		},
		criteria: {
			hint: 'The criteria form comes next. For now, the criteria and their trigger.'
		},
		insp: {
			advancement: 'Advancement',
			name: 'Name',
			kind: 'Kind',
			parent: 'Parent',
			parentNone: 'None (a tab)',
			id: 'Number',
			display: 'Display',
			icon: 'Icon',
			title: 'Title',
			description: 'Description',
			frame: 'Frame',
			frames: { task: 'Task', goal: 'Goal', challenge: 'Challenge' },
			toast: 'Toast',
			chat: 'Chat message',
			hidden: 'Hidden until done',
			hiddenSummary: 'hidden',
			background: 'Background',
			backgroundHint: 'Only on the root of a tab.',
			backgroundNone: 'None',
			backgroundFree: 'Other id',
			criteria: 'Criteria',
			rewards: 'Rewards',
			experience: 'Experience',
			recipes: 'Recipes',
			recipesHint: 'id, Enter to add',
			loot: 'Loot tables',
			function: 'Function',
			functionHint: 'Optional, called after the event. Flows are the recommended way to react.',
			functionError: 'Expected a namespaced id like mypack:reward',
			events: 'Events',
			obtained: 'Obtained',
			newFlow: 'New flow',
			noFlow: 'No flow yet.',
			usedBy: 'Used by',
			nothing: 'Nothing.',
			flowUse: '{flow} · {node}',
			json: 'JSON',
			copy: 'Copy',
			copied: 'Copied',
			jsonNone: 'Not generated: see the problems above.',
			problems: 'Problems'
		},
		text: {
			text: 'Text',
			color: 'Colour',
			colorHint: 'name or #rrggbb',
			colorError: 'A colour name or #rrggbb',
			preview: 'Preview',
			bold: 'Bold',
			italic: 'Italic',
			underlined: 'Underlined',
			strikethrough: 'Strikethrough',
			obfuscated: 'Obfuscated'
		},
		problem: {
			unknown_trigger: 'Criterion {criterion}: trigger {trigger} does not exist in this version. The file is not generated.',
			orphan: 'This advancement is not generated: it, or one of its ancestors, has an error.',
			unused_criterion: 'Criterion {criterion} is in no requirement group.',
			unknown_condition: 'Criterion {criterion}: the condition {key} is unknown for this trigger.'
		},
		trigger: {
			inventory_changed: 'a player\'s inventory changes',
			player_killed_entity: 'a player kills an entity',
			consume_item: 'a player eats or drinks',
			location: 'a player is at a location',
			tick: 'every tick',
			impossible: 'only by command',
			item_used_on_block: 'a player uses an item on a block',
			entity_hurt_player: 'a player is hurt',
			player_hurt_entity: 'a player hurts an entity',
			changed_dimension: 'a player changes dimension',
			enter_block: 'a player enters a block',
			placed_block: 'a player places a block',
			recipe_unlocked: 'a player unlocks a recipe',
			using_item: 'a player uses an item',
			player_interacted_with_entity: 'a player interacts with an entity',
			villager_trade: 'a player trades with a villager',
			effects_changed: 'a player\'s effects change'
		}
	},
	...fields['en-US']
};
