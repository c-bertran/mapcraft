import { lang as fields } from '../fields/lang';

export default {
	menu: {
		name: 'Progrès'
	},
	main: {
		search: 'Nom ou numéro',
		new: 'Nouveau',
		newTab: 'Onglet',
		newDetector: 'Détecteur',
		tabs: 'Onglets',
		detectors: 'Détecteurs',
		noMatch: 'Aucun progrès ne correspond',
		count: '{n} progrès',
		flows: '{n} flux',
		hideVanilla: 'Masquer les onglets vanilla',
		hideVanillaHint: 'Les onglets Minecraft, Nether, End, Aventure et Agriculture disparaissent de cette carte.',
		emptyTitle: 'Aucun progrès',
		emptyHint: 'Un onglet est un arbre de progrès que le joueur voit. Un détecteur est caché et transforme un événement du jeu en événement de flux.',
		select: 'Sélectionnez un progrès pour le modifier.',
		saveFail: 'Impossible d\'enregistrer les progrès',
		deleteAction: 'Supprimer le progrès',
		deleted: '{name} supprimé',
		undo: 'Annuler',
		kind: { progress: 'Progression', detector: 'Détecteur' },
		create: {
			tab: 'Nouvel onglet',
			detector: 'Nouveau détecteur',
			name: 'Nom',
			trigger: 'Événement',
			submit: 'Créer',
			cancel: 'Annuler'
		},
		branch: {
			title: 'Supprimer {name} ?',
			text: 'Il a {n} progrès en dessous.',
			deleteBranch: 'Supprimer la branche',
			lift: 'Remonter les enfants au parent',
			cancel: 'Annuler'
		},
		detector: {
			when: 'Quand',
			arrow: '→',
			flows: '{n} flux',
			help: 'Un détecteur est caché et révoqué aussitôt : il se redéclenche à chaque événement du jeu correspondant. Limitez le flux (une fois par joueur, délai) pour les déclencheurs d\'état.'
		},
		canvas: {
			title: 'Canevas de l\'onglet',
			hint: 'Le canevas façon jeu arrive. En attendant, l\'arbre de l\'onglet en plan.',
			empty: 'Rien ici.'
		},
		criteria: {
			hint: 'Le formulaire des critères arrive. En attendant, les critères et leur déclencheur.'
		},
		insp: {
			advancement: 'Progrès',
			name: 'Nom',
			kind: 'Type',
			parent: 'Parent',
			parentNone: 'Aucun (un onglet)',
			id: 'Numéro',
			display: 'Affichage',
			icon: 'Icône',
			title: 'Titre',
			description: 'Description',
			frame: 'Cadre',
			frames: { task: 'Tâche', goal: 'Objectif', challenge: 'Défi' },
			toast: 'Notification',
			chat: 'Message dans le chat',
			hidden: 'Caché jusqu\'à l\'obtention',
			hiddenSummary: 'caché',
			background: 'Fond',
			backgroundHint: 'Seulement sur la racine d\'un onglet.',
			backgroundNone: 'Aucun',
			backgroundFree: 'Autre id',
			criteria: 'Critères',
			rewards: 'Récompenses',
			experience: 'Expérience',
			recipes: 'Recettes',
			recipesHint: 'id, Entrée pour ajouter',
			loot: 'Tables de butin',
			function: 'Fonction',
			functionHint: 'Facultatif, appelée après l\'événement. Les flux sont la méthode recommandée pour réagir.',
			functionError: 'Un id avec espace de noms, comme monpack:recompense',
			events: 'Événements',
			obtained: 'Obtenu',
			newFlow: 'Nouveau flux',
			noFlow: 'Aucun flux.',
			usedBy: 'Utilisé par',
			nothing: 'Rien.',
			flowUse: '{flow} · {node}',
			json: 'JSON',
			copy: 'Copier',
			copied: 'Copié',
			jsonNone: 'Non généré : voir les problèmes ci-dessus.',
			problems: 'Problèmes'
		},
		text: {
			text: 'Texte',
			color: 'Couleur',
			colorHint: 'nom ou #rrggbb',
			colorError: 'Un nom de couleur ou #rrggbb',
			preview: 'Aperçu',
			bold: 'Gras',
			italic: 'Italique',
			underlined: 'Souligné',
			strikethrough: 'Barré',
			obfuscated: 'Brouillé'
		},
		problem: {
			unknown_trigger: 'Critère {criterion} : le déclencheur {trigger} n\'existe pas dans cette version. Le fichier n\'est pas généré.',
			orphan: 'Ce progrès n\'est pas généré : lui ou l\'un de ses ancêtres a une erreur.',
			unused_criterion: 'Le critère {criterion} n\'est dans aucun groupe d\'exigences.',
			unknown_condition: 'Critère {criterion} : la condition {key} est inconnue pour ce déclencheur.'
		},
		trigger: {
			inventory_changed: 'l\'inventaire d\'un joueur change',
			player_killed_entity: 'un joueur tue une entité',
			consume_item: 'un joueur mange ou boit',
			location: 'un joueur est à un endroit',
			tick: 'à chaque tick',
			impossible: 'seulement par commande',
			item_used_on_block: 'un joueur utilise un objet sur un bloc',
			entity_hurt_player: 'un joueur est blessé',
			player_hurt_entity: 'un joueur blesse une entité',
			changed_dimension: 'un joueur change de dimension',
			enter_block: 'un joueur entre dans un bloc',
			placed_block: 'un joueur pose un bloc',
			recipe_unlocked: 'un joueur débloque une recette',
			using_item: 'un joueur utilise un objet',
			player_interacted_with_entity: 'un joueur interagit avec une entité',
			villager_trade: 'un joueur échange avec un villageois',
			effects_changed: 'les effets d\'un joueur changent'
		}
	},
	...fields['fr-FR']
};
