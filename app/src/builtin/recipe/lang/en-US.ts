export default {
	menu: {
		name: 'Recipe',
	},
	list: 'recipes',
	newRecipe: 'New recipe',
	chooseRecipe: 'Choose a recipe or create one',
	emptyList: 'No recipe yet',
	emptyListHint: 'Create one with the + button.',
	chooseStation: 'Station',
	chooseItem: 'Choose item',
	removeItem: 'Remove item',
	cancel: 'Cancel',
	create: 'Create',
	slot: {
		input: 'ingredient',
		result: 'result',
		template: 'template',
		base: 'base',
		addition: 'addition'
	},
	apply: 'Apply',
	dialog: {
		block: 'block',
		item: 'item',
		search: 'search',
		tag: 'tag',
		noMix: 'A slot takes either several items or one tag, not both.'
	},
	notify: {
		created: 'recipe {name} saved',
		deleted: 'recipe {name} deleted',
		createError: 'recipe {name} was not saved: {e}',
		deleteError: 'recipe {name} was not deleted'
	},
	errors: {
		empty_name: 'the file name is empty',
		incorrect_name: 'the file name only takes a-z, 0-9, _ . -',
		empty_recipes: 'the grid is empty',
		empty_recipe: 'the ingredient is missing',
		empty_result: 'the result is missing',
		incorrect_count: 'the count must be between 1 and 64',
		empty_experience: 'the experience cannot be negative',
		empty_time: 'the time must be above 0',
		empty_template: 'the template is missing',
		empty_base: 'the base is missing',
		empty_addition: 'the addition is missing'
	},
	options: {
		general: 'general',
		station: 'station',
		table: {
			shapeless: 'shapeless',
			exact: 'exact position'
		},
		furnace: {
			experience: 'experience',
			time: 'waiting time'
		},
		count: 'count',
		buttons: {
			create: 'create recipe',
			save: 'save recipe',
			delete: 'delete recipe'
		},
		group: 'group',
		name: 'output name'
	},
	tabs: {
		grid2: 'Crafting 2×2',
		grid3: 'Crafting 3×3',
		furnace: 'furnace',
		blast: 'blast furnace',
		campfire: 'campfire',
		smoker: 'smoker',
		stonecutter: 'stonecutter',
		smithing: 'smithing'
	}
};
