// Sample map « Le phare de Kerlann » for the advancement mockups. Nothing is saved.
// Flat list, parent by id (design §2.2).
const ADV = [
	{ id: 1, kind: 'progress', name: 'Le phare', display: { icon: 'minecraft:spyglass', title: 'Le phare', description: 'Trouver l\'entrée', frame: 'task', background: 'minecraft:gui/advancements/backgrounds/stone', show_toast: true, announce_to_chat: false, hidden: false },
		criteria: [{ name: 'arrive', trigger: 'tick' }], requirements: 'all', rewards: {} },
	{ id: 2, kind: 'progress', name: 'La clé', parent: 1, display: { icon: 'minecraft:trial_key', title: 'La clé', description: 'Ramasser la clé du gardien', frame: 'goal', show_toast: true, announce_to_chat: false, hidden: false },
		criteria: [{ name: 'cle', trigger: 'inventory_changed', conditions: { items: [{ items: 'minecraft:trial_key' }] } }], requirements: 'all', rewards: { experience: 50, recipes: [], loot: [] } },
	{ id: 3, kind: 'progress', name: 'Ouvrir la porte', parent: 2, display: { icon: 'minecraft:iron_door', title: 'La porte du phare', description: 'Actionner le levier de la porte', frame: 'task', show_toast: true, announce_to_chat: false, hidden: false },
		criteria: [{ name: 'levier', trigger: 'item_used_on_block', conditions: { location: { block: 'minecraft:lever' } } }], requirements: 'all', rewards: {} },
	{ id: 4, kind: 'progress', name: 'Escalier', parent: 1, display: { icon: 'minecraft:ladder', title: 'Cent marches', description: 'Gravir l\'escalier du phare', frame: 'task', show_toast: true, announce_to_chat: false, hidden: false },
		criteria: [{ name: 'marches', trigger: 'location', conditions: { location: { biome: 'minecraft:beach' } } }], requirements: 'all', rewards: { experience: 20 } },
	{ id: 5, kind: 'progress', name: 'Le gardien', parent: 3, display: { icon: 'minecraft:iron_sword', title: 'Le gardien', description: 'Vaincre le gardien ou ses ombres', frame: 'challenge', show_toast: true, announce_to_chat: true, hidden: false },
		criteria: [{ name: 'gardien', trigger: 'player_killed_entity', conditions: { entity: { type: 'minecraft:zombie' } } }, { name: 'ombre', trigger: 'player_killed_entity', conditions: { entity: { type: 'minecraft:skeleton' } } }, { name: 'epreuve', trigger: 'item_used_on_block', conditions: { location: { block: 'minecraft:bell' } } }],
		requirements: [['gardien', 'ombre'], ['epreuve']], rewards: { experience: 200, recipes: ['mapcraft:lanterne_de_kerlann'], loot: ['mapcraft:chests/gardien'] } },
	{ id: 6, kind: 'progress', name: 'Sommet', parent: 4, display: { icon: 'minecraft:lantern', title: 'Allumer le feu', description: 'Allumer la lanterne au sommet', frame: 'goal', show_toast: true, announce_to_chat: false, hidden: false },
		criteria: [{ name: 'feu', trigger: 'item_used_on_block', conditions: { location: { block: 'minecraft:lantern', tool: 'minecraft:flint_and_steel' } } }], requirements: 'all', rewards: {} },
	{ id: 7, kind: 'progress', name: 'Repas', parent: 1, display: { icon: 'minecraft:cooked_cod', title: 'Repas du phare', description: '', frame: 'task', show_toast: false, announce_to_chat: false, hidden: true },
		criteria: [{ name: 'morue', trigger: 'consume_item', conditions: { item: { items: 'minecraft:cooked_cod' } } }], requirements: 'all', rewards: {} },
	{ id: 8, kind: 'progress', name: 'Maître du phare', parent: 6, display: { icon: 'minecraft:beacon', title: 'Maître du phare', description: 'Tout rallumer', frame: 'challenge', show_toast: true, announce_to_chat: true, hidden: false },
		criteria: [{ name: 'balise', trigger: 'inventory_changed', conditions: { items: [{ items: 'minecraft:beacon' }] } }, { name: 'monde', trigger: 'changed_dimension', conditions: { to: 'minecraft:the_end' } }], requirements: 'any', rewards: { experience: 500 } },
	{ id: 20, kind: 'progress', name: 'Grotte aux échos', display: { icon: 'minecraft:amethyst_shard', title: 'Grotte aux échos', description: 'Descendre sous la plage', frame: 'task', background: 'minecraft:gui/advancements/backgrounds/adventure', show_toast: true, announce_to_chat: false, hidden: false },
		criteria: [{ name: 'entre', trigger: 'tick' }], requirements: 'all', rewards: {} },
	{ id: 21, kind: 'progress', name: 'Première goutte', parent: 20, display: { icon: 'minecraft:pointed_dripstone', title: 'Première goutte', description: 'Écouter la grotte', frame: 'goal', show_toast: true, announce_to_chat: false, hidden: false },
		criteria: [{ name: 'goutte', trigger: 'location', conditions: { location: { biome: 'minecraft:dripstone_caves' } } }], requirements: 'all', rewards: {} },
	// detectors: no display, no parent, revoked at once
	{ id: 9, kind: 'detector', name: 'Mange une pomme dorée', criteria: [{ name: 'eat', trigger: 'consume_item', conditions: { item: { items: 'minecraft:golden_apple' } } }], requirements: 'all' },
	{ id: 10, kind: 'detector', name: 'Tue un zombie', criteria: [{ name: 'kill', trigger: 'player_killed_entity', conditions: { entity: { type: 'minecraft:zombie' } } }], requirements: 'all' },
	{ id: 11, kind: 'detector', name: 'Sonne la cloche', criteria: [{ name: 'ring', trigger: 'item_used_on_block', conditions: { location: { block: 'minecraft:bell' } } }], requirements: 'all' },
	{ id: 12, kind: 'detector', name: 'Change de dimension', criteria: [{ name: 'dim', trigger: 'changed_dimension', conditions: { from: 'minecraft:overworld', to: 'minecraft:the_nether', mod_extra: { force: true } } }], requirements: 'all' },
	{ id: 13, kind: 'detector', name: 'Ramasse la clé', criteria: [{ name: 'key', trigger: 'inventory_changed', conditions: { items: [{ items: 'minecraft:trial_key' }] } }], requirements: 'all' },
];

// Flows (names only; ids 1, 3, 5, 7 are those of the trigger mockups). listens = advancement ids; tests = has / set nodes.
const FLOWS = [
	{ id: 1, name: 'Porte du phare', listens: [], tests: [{ adv: 2, as: 'condition' }] },
	{ id: 3, name: 'Fin du prologue', listens: [], tests: [{ adv: 1, as: 'action' }] },
	{ id: 5, name: 'Cloche du phare', listens: [], tests: [{ adv: 11, as: 'condition' }] },
	{ id: 7, name: 'Sommet atteint', listens: [8], tests: [] },
	{ id: 8, name: 'Pomme dorée : régénération', listens: [9], tests: [] },
	{ id: 9, name: 'Gourmand du phare', listens: [9], tests: [] },
	{ id: 10, name: 'Le gardien tombe', listens: [10], tests: [] },
	{ id: 11, name: 'Cloche sonnée', listens: [11], tests: [] },
	{ id: 12, name: 'Portail du Nether', listens: [12], tests: [] },
	{ id: 13, name: 'Clé ramassée', listens: [13], tests: [] },
	{ id: 14, name: 'Bienvenue au phare', listens: [1], tests: [] },
	{ id: 15, name: 'Plage : un seul passage', listens: [9], tests: [] },
];

// Trigger table (design §4.4): common fields open, the others behind « Plus de conditions ».
const TRIG = {
	tick: { label: 'Chaque tick', verb: 'un joueur est en jeu', fields: [] },
	impossible: { label: 'Jamais (commandes)', verb: 'une commande l\'accorde', fields: [] },
	consume_item: { label: 'Consomme un objet', verb: 'un joueur mange ou boit', fields: [{ key: 'item', kind: 'item', label: 'Objet', common: true }] },
	player_killed_entity: { label: 'Tue une entité', verb: 'un joueur tue', fields: [{ key: 'entity', kind: 'entity', label: 'Entité', common: true }, { key: 'killing_blow', kind: 'damage_type', label: 'Coup fatal' }] },
	item_used_on_block: { label: 'Utilise un objet sur un bloc', verb: 'un joueur utilise un objet sur', fields: [{ key: 'location', kind: 'block_use', label: 'Bloc visé', common: true }] },
	changed_dimension: { label: 'Change de dimension', verb: 'un joueur change de dimension', fields: [{ key: 'from', kind: 'dimension', label: 'Depuis', common: true }, { key: 'to', kind: 'dimension', label: 'Vers', common: true }] },
	inventory_changed: { label: 'Inventaire modifié', verb: 'un joueur reçoit', state: true, fields: [{ key: 'items', kind: 'item', label: 'Objets', common: true, list: true }, { key: 'slots', kind: 'slots', label: 'Emplacements' }] },
	location: { label: 'Position', verb: 'un joueur se trouve dans', state: true, fields: [{ key: 'location', kind: 'location', label: 'Lieu', common: true }] },
};
// Predicate editors: frequent keys first, the rest behind « Ajouter une condition » (level 3).
const KINDS = {
	item: { freq: [['items', 'Objet ou tag'], ['count', 'Quantité']], rest: ['components', 'predicates', 'nbt'] },
	entity: { freq: [['type', 'Type'], ['flags', 'Drapeaux']], rest: ['nbt', 'equipment', 'effects', 'distance', 'location', 'team', 'passenger', 'vehicle', 'targeted_entity'] },
	block_use: { freq: [['block', 'Bloc'], ['tool', 'Objet en main']], rest: ['state', 'biome', 'structure', 'dimension', 'light'] },
	location: { freq: [['block', 'Bloc'], ['biome', 'Biome']], rest: ['structure', 'dimension', 'light', 'fluid', 'smokey'] },
	damage_type: { freq: [['tags', 'Étiquette'], ['direct_entity', 'Entité directe']], rest: ['source_entity', 'is_direct'] },
	slots: { freq: [['occupied', 'Occupés'], ['full', 'Pleins']], rest: ['empty'] },
};
const DIMS = ['', 'minecraft:overworld', 'minecraft:the_nether', 'minecraft:the_end'];
const BACKGROUNDS = ['stone', 'adventure', 'nether', 'end', 'husbandry'].map((n) => `minecraft:gui/advancements/backgrounds/${n}`);
const FRAMES = { task: 'Tâche', goal: 'Objectif', challenge: 'Défi' };
const TOAST_HEAD = { task: 'Progrès effectué !', goal: 'Objectif atteint !', challenge: 'Défi relevé !' };

// French names (article, noun) for sentences; fallback: the id with spaces.
const NAME = {
	golden_apple: ['une', 'pomme dorée'], zombie: ['un', 'zombie'], skeleton: ['un', 'squelette'], bell: ['une', 'cloche'], lever: ['un', 'levier'],
	trial_key: ['une', 'clé d\'épreuve'], lantern: ['une', 'lanterne'], beacon: ['une', 'balise'], cooked_cod: ['une', 'morue cuite'], flint_and_steel: ['un', 'briquet'],
	overworld: ['l\'', 'Overworld'], the_nether: ['le', 'Nether'], the_end: ['l\'', 'End'], beach: ['la', 'plage'], dripstone_caves: ['les', 'grottes de dripstone'],
};
const ICON_C = { spyglass: '#5fb6c9', trial_key: '#d9b43c', iron_door: '#bfc5cc', ladder: '#9b7a45', iron_sword: '#aab4be', lantern: '#e6a23a', cooked_cod: '#c98d5a', beacon: '#6fe0e8', amethyst_shard: '#b07ae0', pointed_dripstone: '#8a6b4c', golden_apple: '#e3b03b' };

const bare = (id) => String(id ?? '').replace(/^#/, '').replace(/^[a-z_]+:/, '');
const nameOf = (id) => { const n = NAME[bare(id)]; return n ? (n[0].endsWith('\'') ? n[0] + n[1] : `${n[0]} ${n[1]}`) : bare(id).replace(/_/g, ' '); };
const flowsOf = (advId) => FLOWS.filter((f) => f.listens.includes(advId));
const usersOf = (advId) => FLOWS.filter((f) => f.tests.some((t) => t.adv === advId));
