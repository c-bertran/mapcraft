export default {
	menu: {
		name: 'recette',
	},
	list: 'recettes',
	newRecipe: 'Nouvelle recette',
	chooseRecipe: 'Choisissez ou créez une recette',
	emptyList: 'Aucune recette',
	emptyListHint: 'Créez-en une avec le bouton +.',
	chooseStation: 'Atelier',
	chooseItem: 'Choisir un objet',
	removeItem: 'Retirer l’objet',
	cancel: 'Annuler',
	create: 'Créer',
	slot: {
		input: 'ingrédient',
		result: 'résultat',
		template: 'modèle',
		base: 'base',
		addition: 'ajout'
	},
	apply: 'Appliquer',
	dialog: {
		block: 'bloc',
		item: 'objet',
		search: 'recherche',
		tag: 'étiquette',
		noMix: 'Un emplacement prend soit plusieurs objets, soit une étiquette, pas les deux.'
	},
	notify: {
		created: 'recette {name} enregistrée',
		deleted: 'recette {name} supprimée',
		createError: 'la recette {name} n’a pas été enregistrée : {e}',
		deleteError: 'la recette {name} n’a pas été supprimée'
	},
	errors: {
		empty_name: 'le nom du fichier est vide',
		incorrect_name: 'le nom du fichier n’accepte que a-z, 0-9, _ . -',
		empty_recipes: 'la grille est vide',
		empty_recipe: 'il manque l’ingrédient',
		empty_result: 'il manque le résultat',
		incorrect_count: 'la quantité doit être entre 1 et 64',
		empty_experience: 'l’expérience ne peut pas être négative',
		empty_time: 'le temps doit être supérieur à 0',
		empty_template: 'il manque le modèle',
		empty_base: 'il manque la base',
		empty_addition: 'il manque l’ajout'
	},
	options: {
		general: 'général',
		station: 'atelier',
		table: {
			shapeless: 'sans forme',
			exact: 'position exacte'
		},
		furnace: {
			experience: 'expérience',
			time: 'temps d\'attente'
		},
		count: 'quantité',
		buttons: {
			create: 'créer la recette',
			save: 'sauvegarder la recette',
			delete: 'supprimer la recette'
		},
		group: 'groupe',
		name: 'nom du fichier'
	},
	tabs: {
		grid2: 'Fabrication 2×2',
		grid3: 'Fabrication 3×3',
		furnace: 'fourneau',
		blast: 'haut fourneau',
		campfire: 'feu de camp',
		smoker: 'fumoir',
		stonecutter: 'tailleur de pierre',
		smithing: 'table de forgeron'
	}
};
