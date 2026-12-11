---
title: "Flux"
description: "Construire la logique de votre map en petits graphes : un événement, des conditions, des actions"
---

> Un flux est un petit graphe : un événement, puis des conditions et des actions qui appellent ce que vos autres éditeurs ont créé. Mapcraft le compile en fonctions.

Un flux a **un seul nœud événement**, puis des nœuds **condition** et **action** reliés par des liens. Un flux ne peut pas
boucler. Quand l’événement se déclenche, le flux s’exécute depuis l’événement le long des liens ; quand un port a
plusieurs liens, ils s’exécutent de haut en bas, comme dessinés.

L’éditeur montre la liste des flux, le graphe (déplacer, zoomer, glisser les nœuds, tirer depuis un port pour relier),
une palette de nœuds par module et un inspecteur pour le nœud choisi. Les sélecteurs listent vos cinématiques, sons, zones
et drapeaux. Un flux peut être activé ou désactivé, et le panneau **Problèmes** liste ce qui ne va pas.

## Qui est `@s`

Chaque événement a un **activateur** : le joueur (ou l’entité) qui l’a provoqué. Les actions qui visent quelqu’un ont un
champ **Qui** :

- **Activateur** (seulement si l’événement en a un),
- **Tous les joueurs**, **Joueur le plus proche**,
- **Joueurs dans la zone** *X*,
- **Sélecteur** : un sélecteur Minecraft que vous écrivez.

Les événements sans activateur (map chargée, minuteur, drapeau de map modifié) s’exécutent en tant que le serveur : une
action visant l’activateur est refusée dans Problèmes.

## Limites de l’événement

Chaque nœud événement a une **limite** :

- **À chaque fois**,
- **Une fois par joueur**,
- **Une fois par map**,
- **Délai** de N secondes (par joueur s’il y a un activateur, sinon pour la map).

*Zone : dedans* accepte aussi **toutes les N secondes** pour ralentir le flux.

## Événements

| Module | Événement | Activateur |
|---|---|---|
| Zone | entre, sort, est dedans | joueur |
| Zone | premier joueur entré (*occupée*), dernier joueur sorti (*vide*) | le joueur entré ou sorti |
| Zone | une entité entre, sort (la zone doit suivre les entités) | entité |
| Cinématique | démarre, atteint un de ses événements (à son temps de début), se termine | joueur (chaque spectateur) |
| Map | map chargée, toutes les N secondes, un joueur rejoint, un joueur réapparaît (vivant après une mort) | aucun, aucun, joueur, joueur |
| Flux | drapeau modifié | aucun pour un drapeau de map, le joueur pour un drapeau joueur |
| Flux | appelé par un autre flux | joueur |

## Conditions

Chaque condition a un port **oui** et un port **non**.

| Module | Condition |
|---|---|
| Flux | drapeau comparé à une valeur (=, ≠, <, ≤, >, ≥) ; chance aléatoire (pourcentage) |
| Zone | le joueur est dans une zone ; nombre d’entités suivies dans une zone comparé à une valeur |
| Joueur | a un tag ; score d’un objectif comparé à une valeur ; tient un objet (main ou main secondaire) ; mode de jeu |
| Brut | un test `execute if …` que vous écrivez |

Le test est évalué une seule fois : une action de la branche *oui* ne peut pas changer la branche exécutée.

## Actions

| Module | Actions |
|---|---|
| Cinématique | jouer (qui), arrêter (qui) |
| Son | jouer à un joueur, émettre en un point, dire une réplique, tout arrêter, musique (après le morceau, ou tout de suite) |
| Zone | activer ou désactiver une zone |
| Joueur | téléporter, texte titre / sous-titre / barre d’action / chat, donner un objet, effet, mode de jeu, ajouter ou retirer un tag |
| Flux | définir, ajouter à ou retirer d’un drapeau ; appeler un flux ; activer ou désactiver un flux ; **Attendre** |
| Brut | commandes (une par ligne) ; fichier de fonction |

### Attendre

**Attendre** met la branche en pause N ticks. Avec un activateur, chaque joueur reprend à son heure : deux joueurs qui
arrivent au nœud à des moments différents continuent tous deux à temps. Un joueur qui rejoint la map perd ses attentes en cours.

### Fichier de fonction

Le nœud **fichier de fonction** appelle un `.mcfunction` que vous écrivez à la main, dans
`flow/<id>/user/n<nœud>.mcfunction`. Mapcraft le crée une fois avec un commentaire et ne l’écrase jamais.

## Drapeaux

Un drapeau est un entier nommé (lettres a-z, chiffres, `_`, 32 caractères au plus), avec une **valeur initiale** :

- **Map** : une valeur pour toute la map (score `#<nom>` dans `MC_Flag`).
- **Joueur** : une valeur par joueur (objectif `mcf.<nom>`).

Un rechargement garde la progression : la valeur initiale d’un drapeau de carte, et l’état « actif au départ » d’une zone
ou d’un flux, ne sont réappliqués que si vous les changez dans l’éditeur (un drapeau de joueur part de sa valeur initiale
pour un joueur qui n’en a pas encore). L’événement
**drapeau modifié** ne se déclenche que par l’action drapeau d’un flux : vos propres commandes ne sont pas vues. Pour le
déclencher à la main, appelez `function #mapcraft-data:on/flag/<nom>` dans votre fonction.

## Problèmes

Les flux sont vérifiés pendant l’édition. Erreurs : un nœud nomme une zone, cinématique, son, musique, drapeau ou flux
qui n’existe pas ; une action demande un activateur que l’événement ne donne pas ; un événement entité sur une zone qui ne
suit pas les entités. Avertissements : un flux sans événement ; un nœud qu’aucun lien n’atteint ; une zone à liste
d’entités vide ; un flux activé qui en appelle un désactivé.

## Déboguer en jeu

Lancez `/function mapcraft:debug/on` pour écrire dans le chat ce que font les zones et les flux : un joueur qui entre
dans une zone ou en sort, un flux qui se lance (ou pourquoi il est ignoré : désactivé, déjà lancé, délai), chaque nœud,
et la branche que prend une condition. Une demi-seconde après, il vérifie que le tick de Mapcraft tourne, puis liste
les zones et les flux de la carte avec leur état. `/function mapcraft:debug/off` l’arrête. Coupée, chaque ligne de
trace ne coûte qu’un test de score.

S’il indique que le tick ne tourne pas, le jeu n’a pas pu charger le tag `minecraft:tick` (une seule fonction manquante
suffit à écarter tout le tag) : cherchez `Couldn't load tag minecraft:tick` dans le log du jeu, puis `/reload`.

## Données générées

Chaque flux `<id>` est dans `mapcraft-data:flow/<id>/` : `entry` (interrupteur, ralentissement, limite, puis le flux) et un
`n<k>` par nœud. Les limites utilisent le tag `mc.f.<id>` et les objectifs `MC_Flow`, `mc.fc.<id>` (délai). Un flux écoute son
événement en ajoutant son `entry` au tag de fonction de cet événement, comme `#mapcraft-data:on/zone/3/enter`, `on/load`,
`on/join`, `on/timer/<n>` ou `on/cutscene/<id>/end`. Vos propres packs peuvent brancher les mêmes tags.
