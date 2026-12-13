---
title: "Progrès"
description: "Créez des onglets de progrès que le joueur voit, et des détecteurs qui transforment les événements du jeu en événements de flux"
---

> Un progrès est un objectif de l'écran `L` du jeu. Mapcraft en édite deux sortes : des **onglets** que le joueur voit, et
> des **détecteurs** cachés qui transforment n'importe quel événement vanilla en quelque chose auquel un
> [flux](/fr/editors/flows/) peut réagir.

## La liste

La liste de gauche a deux groupes. Les **Onglets** montrent chaque onglet en arbre (icône du cadre, titre, `#id`). Les
**Détecteurs** sont à plat : l'événement, le `#id` et le nombre de flux qui l'écoutent. Cherchez par nom ou par numéro.
**Nouveau** crée un *Onglet* ou un *Détecteur*.

Supprimer un progrès qui en a d'autres dessous demande : supprimer la branche, ou remonter les enfants chez son parent.
Chaque suppression affiche un message *Annuler*. Tout est enregistré au fil des modifications : il n'y a pas de bouton
Enregistrer.

## Onglets et canevas

Un onglet est un progrès racine (sans parent) et tout ce qui est dessous. Sélectionnez un progrès d'un onglet et le centre
montre l'onglet comme le jeu le dessine : son fond, les cadres tâche / objectif / défi, les icônes et les traits.

- Cliquez un nœud pour le sélectionner. **Ajouter un enfant** ajoute un progrès sous celui qui est sélectionné.
- **Glissez un nœud sur un autre** pour en faire un enfant de ce nœud. Déposez-le sur le nœud d'un autre onglet pour l'y
  déplacer. Un dépôt qui ferait une boucle est refusé.
- **Aperçu du toast** montre la notification avec la couleur du cadre.

La position d'un nœud est calculée, jamais enregistrée : déplacer, c'est seulement changer le *Parent* (aussi dans
l'inspecteur). Un onglet n'apparaît dans le jeu qu'une fois qu'un de ses progrès a été accordé au joueur.

## Progrès, affichage et récompenses

- **Progrès** : nom (pour vous ; c'est aussi le titre par défaut), type, parent, numéro.
- **Affichage** : icône, titre et description (texte, couleur, gras, italique, souligné, barré, obscurci, avec un aperçu en
  direct), cadre, toast, message dans le chat, caché jusqu'à l'obtention, et le fond de l'onglet (racine seulement).
- **Récompenses** : expérience, recettes, tables de butin, et une **fonction** facultative appelée après l'événement. Pour
  réagir à un progrès, les [flux](/fr/editors/flows/) sont recommandés ; la fonction sert à garder le modèle vanilla lisible.

## Détecteurs

Un détecteur est un progrès sans affichage ni parent. Quand il est obtenu, il est **retiré aussitôt**, donc il se redéclenche
au prochain événement qui correspond. Choisissez l'un des 58 déclencheurs vanilla à la création (*un joueur mange*, *tue
une entité*, *change de dimension*, *utilise un objet sur un bloc*…), réglez ses conditions, puis écoutez-le depuis un
flux avec l'événement **Un progrès est obtenu**.

Certains déclencheurs (*l'inventaire change*, *à un endroit*, *à chaque tick*, *entre dans un bloc*, *les effets
changent*) sont des déclencheurs « d'état » : ils se déclenchent à chaque changement correspondant, donc souvent. Donnez
une limite au flux (une fois par joueur, ou un délai).

Depuis l'éditeur de flux, le champ `progrès` propose **Nouveau détecteur…** et **Ouvrir dans l'éditeur de progrès**.
L'éditeur de progrès propose **Nouveau flux** de la même façon.

## Critères

Un progrès a besoin d'au moins un critère. Chacun a un nom (`a-z`, `0-9`, `_`, unique dans le progrès) et un
déclencheur. Le formulaire dessous se construit d'après le déclencheur :

- les conditions usuelles sont ouvertes ;
- **Plus de conditions** liste les autres, et **Conditions du joueur** le prédicat sur le joueur ;
- **JSON brut** montre les conditions en JSON. Modifiez-le et quittez le champ pour l'appliquer. Ce que le formulaire ne
  connaît pas est gardé tel quel et montré sous forme de pastille, jamais supprimé.

## Exigences

À partir de deux critères : **Tous** (chaque critère), **Un seul** (un suffit) ou des groupes **Personnalisés**, lus comme
*(a ou b) et c* : un groupe est rempli quand un de ses critères l'est, le progrès quand chaque groupe l'est. Un critère
dans aucun groupe est signalé comme un problème.

## Flux

Le module ajoute trois nœuds à l'[éditeur de flux](/fr/editors/flows/) :

| Nœud | Type | Fait |
|---|---|---|
| **Un progrès est obtenu** | événement | Se déclenche quand le joueur obtient le progrès (un détecteur : à chaque fois qu'il correspond). |
| **Le joueur a un progrès** | condition | Vrai si le joueur l'a, ou seulement un de ses critères. Un détecteur est retiré aussitôt : c'est toujours faux. |
| **Accorder ou retirer un progrès** | action | `advancement grant` ou `revoke`, avec une portée : celui-ci seul, à partir de, jusqu'à, ou de bout en bout. |

## Masquer les onglets vanilla

*Masquer les onglets vanilla* dans l'en-tête de la liste retire de la carte les onglets Minecraft, Nether, End, Aventure et
Agriculture. Rechargez le monde pour le voir.

Tant que les onglets sont masqués, le jeu ne connaît plus les progrès vanilla et efface la progression des joueurs sur
ceux-ci. Désactiver l'option ne la rend pas : chaque onglet ne réapparaît qu'une fois son progrès racine de nouveau obtenu
(un établi pour *Minecraft*, entrer dans le Nether pour *Nether*, etc.). Pour tester, utilisez
`/advancement grant @s only minecraft:story/root`.

## Fichiers générés

Chaque progrès est `mapcraft-data:<id>` (`data/mapcraft-data/advancement/<id>.json`). L'identifiant est stable : renommer,
changer de parent ou passer dans un autre onglet le conserve, donc les joueurs gardent leur avancée et vos sélecteurs
continuent de marcher. Chacun reçoit aussi une fonction `mapcraft-data:advancement/<id>/done` qui appelle le tag
`#mapcraft-data:on/advancement/<id>/done`, que les flux écoutent. L'inspecteur liste le JSON généré et les problèmes qui
empêchent un fichier d'être généré (déclencheur inconnu, critère dans aucun groupe, parent inexistant).
