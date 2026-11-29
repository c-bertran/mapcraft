export default {
	seq: {
    relief: 'Relief',
    refresh: 'Actualiser',
    reliefHint: 'Le monde sur disque peut être en retard sur le jeu. En solo, Échap met en pause et sauvegarde.',
    reliefCapped: 'Zone du relief limitée à 512 × 512 blocs.',
    reliefError: 'Impossible de charger le relief',
    armed: "En attente de la position en jeu (Échap pour annuler)",
  "time": "Temps",
  "camera": "Caméra",
  "actors": "Acteurs",
  "actor": "Acteur",
  "events": "Événements",
  "event": "Événement",
  "add": "Ajouter",
  "once": "Une fois",
  "span": "À chaque tick",
  "key": "Clé",
  "options": "Options",
  "fixed_start": "Au début",
  "fixed_during": "À chaque tick",
  "fixed_end_hook": "Quand le joueur quitte",
  "type": "Temps",
  "content": "Contenu",
  "command": "Commande",
  "file": "Fichier mcfunction",
  "openFile": "Ouvrir dans l’éditeur",
  "delete": "Supprimer",
  "play": "Lire",
  "pause": "Pause",
  "playGame": "Jouer en jeu",
  "copied": "Commande copiée",
  "topView": "Vue de dessus",
  "noKeys": "Ajoutez une clé de caméra pour commencer",
  "transition": "Transition",
  "cut": "Coupe",
  "takePosition": "Prendre ma position en jeu (Échap pour annuler)",
  "entity": "Entité",
  "entityId": "Identifiant de l’entité",
  "data": "Données SNBT",
  "customPresence": "Présence personnalisée",
  "from": "De (s)",
  "to": "À (s ou end)",
  "ai": "IA",
  "silent": "Silencieux",
  "invulnerable": "Invulnérable",
  "gravity": "Gravité",
  "addKey": "Ajouter une clé à la tête de lecture",
  "duration": "Durée",
  "origin": "Origine",
  "last": "Dernière position de caméra",
  "point": "Position",
  "copy": "Copier"
},
	notification: 'Une cinématique a reçu une modification',
	menu: {
		name: 'cinématique',
	},
	list: {
		title: 'liste des cinématiques',
		add: 'ajouter une cinématique',
		addName: 'nom de la cinématique'
	},
	option: {
		title: 'options',
		name: 'nom',
		description: 'description',
		smooth: {
			label: 'trajet lissé',
			desc: 'la caméra suit une courbe qui passe par les points au lieu de lignes droites'
		},
		end: {
			title: 'fin de la cinématique',
			origin: {
				label: 'renvoyer le joueur à sa position de départ',
				desc: 'au début, la position exacte du joueur est enregistrée ; à la fin, il y est renvoyé'
			},
			last: {
				label: 'laisser le joueur au dernier point',
				desc: 'à la fin, le joueur reste là où la caméra s\'est arrêtée'
			},
			point: {
				label: 'téléporter le joueur à une position',
				desc: 'à la fin, le joueur est téléporté à la position ci-dessous (pieds)'
			}
		}
	},
	content: {
		menu: {
			editStart: 'modifier le mcfunction de départ',
			editDuring: 'modifier le mcfunction exécuté pendant la scène',
			editEnd: 'modifier le mcfunction de fin',
			option: 'modifier les options',
			save: {
				start: 'sauvegarder la cinématique',
				fail: 'échec de la sauvegarde',
			},
			autosave: {
				fail: 'échec de l\'auto-sauvegarde',
			},
			generate: {
				start: 'générer la cinémantique',
				fail: 'échec de la génération'
			}
		},
		header: {
			time: 'temps',
			x: 'x',
			y: 'y',
			z: 'z',
			rx: 'rx',
			ry: 'ry',
			duration: 'durée',
			transition: 'transition'
		},
		table: {
			s: 's',
			error: {
				noData: 'la valeur est obligatoire',
				noNeg: 'ne peut être négatif'
			}
		}
	}
};
