export default {
	build: {
		article: {
			1: 'Vous avez fini votre carte ? Il est donc temps de lancer la construction de celle-ci',
			2: 'Via cette fonction, toute votre carte sera générée, optimisée et archivée dans un seul fichier',
			3: 'Cette étape peut prendre quelques minutes et peu faire geler la fenêtre de l\'application. Néanmoins ne vous inquiétez pas et prenez votre mal en patience',
		},
		1: 'création d\'un répertoire temporaire',
		2: 'copie dans le répertoire temporaire',
		3: 'création d\'un répertoire datapack dans le répertoire temporaire',
		4: 'construction du pack de ressources',
		5: 'construction du pack de données',
		6: 'nettoyage du répertoire temporaire du pack de ressources et de données',
		7: 'nettoyage du répertoire temporaire',
		8: 'votre carte est prête !',
		download: 'télécharger',
		reinstall: {
			text: 'Réinstalle de zéro le datapack de Mapcraft de la carte ouverte et le resource pack Mapcraft_[version]. Le resource pack de la carte (Mapcraft_[carte]) et mapcraft-data sont conservés.',
			button: 'réinstaller les packs Mapcraft',
			confirm: 'cliquer encore pour confirmer',
			done: 'Packs Mapcraft réinstallés. En jeu : /reload pour le datapack, F3+T pour le resource pack.'
		}
	},
	directory: {
		title: 'Chemin des dossiers',
		game: 'Jeu',
		resource: 'Ressource',
		save: 'Sauvegarde',
		temp: 'Temporaire'
	},
	minecraftVersion: {
		title: 'Vous venez de changer de version',
		version: '{from} vers {to}',
		text: 'Changer de version n\'est pas anodin. Beaucoup de choses peuvent changer entre les différentes versions de Minecraft, et donc sur les données générées par Mapcraft. Celui-ci essaiera d\'adapter les données dans la mesure du possible, mais des erreurs peuvent se produire. N\'oubliez pas de vérifier vos données.',
		ok: 'J\'ai compris'
	},
	minecraftUser: {
		title: 'Nom d\'utilisateur Minecraft',
		tooltip: 'Le nom d\'utilisateur que vous utilisez dans le jeu : Mapcraft n\'interceptera que vos commandes. Laissez vide pour détecter les commandes de tous les joueurs',
		askTitle: 'Filtrer les commandes par joueur ?',
		ask: 'Entrez votre pseudo Minecraft pour que Mapcraft ne détecte que vos commandes /mapcraft. Sans pseudo, les commandes de tous les joueurs sont détectées. Modifiable dans Options.',
		filter: 'Filtrer',
		noFilter: 'Tout détecter'
	},
	name: {
		pack: 'Pack de données',
		resource: 'Pack de ressources'
	}
};
