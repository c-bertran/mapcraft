const en = {
	fields: {
		common: { add: 'Add condition', remove: 'Remove', invalidJson: 'Invalid JSON', notObject: 'Must be a JSON object ({ ... })' },
		range: { range: 'Range', min: 'Min', max: 'Max' },
		ids: {
			pick: 'Pick from the list', type: 'id or #tag, Enter to add',
			tagInList: 'A #tag must stand alone: it cannot be mixed with other ids.',
			recipes: 'Recipes', loot_tables: 'Loot tables', recipe: 'Recipe'
		},
		item: { items: 'Items', count: 'Count', components: 'Components (JSON)', predicates: 'Predicates (JSON)' },
		enchantment: { enchantments: 'Enchantment', levels: 'Levels', add: 'Add enchantment', remove: 'Remove enchantment' },
		block: { blocks: 'Blocks', state: 'State', nbt: 'NBT' },
		state: { key: 'Property', value: 'Value', add: 'Add property', remove: 'Remove property' },
		fluid: { fluids: 'Fluids', state: 'State' },
		light: { light: 'Light' },
		potion: { potion: 'Potion' },
		dimension: { dimension: 'Dimension' },
		distance: { x: 'X', y: 'Y', z: 'Z', horizontal: 'Horizontal', absolute: 'Absolute' },
		location: {
			block: 'Block', biomes: 'Biomes', structures: 'Structures', dimension: 'Dimension', position: 'Position',
			fluid: 'Fluid', light: 'Light level', smokey: 'Smoky (campfire)', can_see_sky: 'Sees the sky', yes: 'Yes', no: 'No'
		}
	}
};

const fr: typeof en = {
	fields: {
		common: { add: 'Ajouter une condition', remove: 'Retirer', invalidJson: 'JSON invalide', notObject: 'Doit être un objet JSON ({ ... })' },
		range: { range: 'Intervalle', min: 'Min', max: 'Max' },
		ids: {
			pick: 'Choisir dans la liste', type: 'id ou #tag, Entrée pour ajouter',
			tagInList: 'Un #tag doit être seul : on ne peut pas le mélanger à d\'autres ids.',
			recipes: 'Recettes', loot_tables: 'Tables de butin', recipe: 'Recette'
		},
		item: { items: 'Objets', count: 'Quantité', components: 'Composants (JSON)', predicates: 'Prédicats (JSON)' },
		enchantment: { enchantments: 'Enchantement', levels: 'Niveaux', add: 'Ajouter un enchantement', remove: 'Retirer l\'enchantement' },
		block: { blocks: 'Blocs', state: 'État', nbt: 'NBT' },
		state: { key: 'Propriété', value: 'Valeur', add: 'Ajouter une propriété', remove: 'Retirer la propriété' },
		fluid: { fluids: 'Fluides', state: 'État' },
		light: { light: 'Lumière' },
		potion: { potion: 'Potion' },
		dimension: { dimension: 'Dimension' },
		distance: { x: 'X', y: 'Y', z: 'Z', horizontal: 'Horizontale', absolute: 'Absolue' },
		location: {
			block: 'Bloc', biomes: 'Biomes', structures: 'Structures', dimension: 'Dimension', position: 'Position',
			fluid: 'Fluide', light: 'Niveau de lumière', smokey: 'Enfumé (feu de camp)', can_see_sky: 'Voit le ciel', yes: 'Oui', no: 'Non'
		}
	}
};

export const lang = { 'en-US': en, 'fr-FR': fr };
export default lang;
