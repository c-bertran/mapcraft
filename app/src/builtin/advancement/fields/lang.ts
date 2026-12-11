const en = {
	fields: {
		common: { add: 'Add condition', remove: 'Remove', invalidJson: 'Invalid JSON', notObject: 'Must be a JSON object ({ ... })', addRow: 'Add' },
		tri: { any: 'Any', yes: 'Yes', no: 'No' },
		entity: {
			entity_type: 'Type', nbt: 'NBT', flags: 'Flags', location: 'Location', stepping_on: 'Standing on', distance: 'Distance', effects: 'Effects',
			equipment: 'Equipment', vehicle: 'Vehicle', passenger: 'Passenger', targeted_entity: 'Targeted entity', team: 'Team',
			components: 'Components (JSON)', predicates: 'Predicates (JSON)', other: 'Other predicates (JSON)'
		},
		entityFlags: {
			is_on_fire: 'On fire', is_sneaking: 'Sneaking', is_sprinting: 'Sprinting', is_swimming: 'Swimming', is_baby: 'Baby',
			is_on_ground: 'On the ground', is_flying: 'Flying', is_in_water: 'In water', is_fall_flying: 'Gliding'
		},
		effects: { effects: 'Effects', effect: 'Effect', amplifier: 'Amplifier', duration: 'Duration (ticks)', ambient: 'Ambient', visible: 'Visible', add: 'Add effect', remove: 'Remove effect' },
		equipment: { head: 'Head', chest: 'Chest', legs: 'Legs', feet: 'Feet', mainhand: 'Main hand', offhand: 'Off hand', body: 'Body', saddle: 'Saddle' },
		damage: { dealt: 'Dealt', taken: 'Taken', blocked: 'Blocked', source_entity: 'Source entity', type: 'Damage type' },
		damageType: { tags: 'Tags', tag: 'Tag', expected: 'Expected', source_entity: 'Source entity', direct_entity: 'Direct entity', is_direct: 'Direct', add: 'Add tag', remove: 'Remove tag' },
		slots: { empty: 'Empty', occupied: 'Occupied', full: 'Full' },
		blockUse: { location: 'Clicked block', tool: 'Tool used' },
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
		common: { add: 'Ajouter une condition', remove: 'Retirer', invalidJson: 'JSON invalide', notObject: 'Doit être un objet JSON ({ ... })', addRow: 'Ajouter' },
		tri: { any: 'Peu importe', yes: 'Oui', no: 'Non' },
		entity: {
			entity_type: 'Type', nbt: 'NBT', flags: 'États', location: 'Position', stepping_on: 'Posée sur', distance: 'Distance', effects: 'Effets',
			equipment: 'Équipement', vehicle: 'Monture', passenger: 'Passager', targeted_entity: 'Entité ciblée', team: 'Équipe',
			components: 'Composants (JSON)', predicates: 'Prédicats (JSON)', other: 'Autres prédicats (JSON)'
		},
		entityFlags: {
			is_on_fire: 'En feu', is_sneaking: 'Accroupie', is_sprinting: 'Court', is_swimming: 'Nage', is_baby: 'Bébé',
			is_on_ground: 'Au sol', is_flying: 'Vole', is_in_water: 'Dans l\'eau', is_fall_flying: 'Plane'
		},
		effects: { effects: 'Effets', effect: 'Effet', amplifier: 'Amplificateur', duration: 'Durée (ticks)', ambient: 'Ambiant', visible: 'Visible', add: 'Ajouter un effet', remove: 'Retirer l\'effet' },
		equipment: { head: 'Tête', chest: 'Torse', legs: 'Jambes', feet: 'Pieds', mainhand: 'Main principale', offhand: 'Main secondaire', body: 'Corps', saddle: 'Selle' },
		damage: { dealt: 'Infligés', taken: 'Subis', blocked: 'Bloqués', source_entity: 'Entité source', type: 'Type de dégâts' },
		damageType: { tags: 'Étiquettes', tag: 'Étiquette', expected: 'Attendue', source_entity: 'Entité source', direct_entity: 'Entité directe', is_direct: 'Direct', add: 'Ajouter une étiquette', remove: 'Retirer l\'étiquette' },
		slots: { empty: 'Vides', occupied: 'Occupés', full: 'Pleins' },
		blockUse: { location: 'Bloc cliqué', tool: 'Objet utilisé' },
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
