---
title: "Progrès"
description: "Créez vos propres progrès"
---

## Progrès

> Créez vos propres progrès

![](/docs/imgs/builtin/advancement/main.png)

## Sélection

![](/docs/imgs/builtin/advancement/select.png)

Pour sélectionner un progrès, cliquez sur celui que vous souhaitez dans la liste. Le progrès sélectionné apparaît en gris.

## Création

![](/docs/imgs/builtin/advancement/select.png)

En haut de la liste, il suffit de cliquer sur le bouton ``

## Modification et génération

![](/docs/imgs/builtin/advancement/tree.png)

Lorsqu'un progrès est sélectionné, un graphique composé de nœuds et de formulaires apparaît.

- `en haut à gauche` changer le nom de votre progrès
- `en haut à droite` vous avez trois boutons à votre dispostion :
  1. Sauvegarder le progrès actuel
  2. Générer le progrès pour le jeu
  3. Supprimer le progrès actuel

La partie principale est un arbre représentant les différents enfants de votre progrès. Pour modifier l'un d'entre eux, il suffit de cliquer sur celui que vous souhaitez.

Deux boutons sont présents à droite des enfants :

1. Ajouter un enfant à l'enfant actuel
2. Retirer l'enfant, attention retire aussi tous les enfants qui lui sont liés

## Édition des enfants

#### Racine

![](/docs/imgs/builtin/advancement/root.png)

> Changez les informations d'affichage de votre progrès actuel. Ces données s'appliquent à tous les nœuds

- `Background image` Texture d'arrière-plan appliquée dans la fenêtre correspondante

#### Affichage

![](/docs/imgs/builtin/advancement/display.png)

> Modifier l'affichage du nœud sélectionné dans le jeu

- `Utilitaire` `Optionnel` Désactiver l'onglet d'affichage, utile pour les progrès qui sont destinés à exécuter des fonctions, etc...
- `Title` Titre principal de l'enfant
- `Description` Description de l'enfant
- `Élément` Icône des enfants, peut être un bloc ou un élément
- `NBT` `Optionnel` Données NBT
- `Cadre` Dans l'ordre : `Normal` / `Goal` / `Challenge` ![](/docs/imgs/builtin/advancement/frame.png)
- `Toast de présentation ?` Displays a notification on the player's screen if a player gets the progress
- `Annoncer dans le chat ?` Annonce dans le chat si un joueur obtient le progrès
- `Caché ?` Aucune notification ne sera visible

#### Critère

![](/docs/imgs/builtin/advancement/criteria.png)

> Ajouter un critère à l'enfant actuel

Pour ajouter un nouveau critère, cliquez sur le bouton en haut de la zone.

Un nouveau bloc apparaît alors, avec un nom pré-rempli généré aléatoirement. Vous pouvez le modifier, mais il ne doit pas y avoir deux noms équivalents sur le même enfant.

Dans la barre de recherche, vous pouvez sélectionner l'un des nombreux déclencheurs existants et le personnaliser entièrement. Une fois sélectionné, un formulaire apparaît en bas de page.

Pour supprimer un critère, cliquez sur la croix en haut à droite du bloc.

#### Exigences

![](/docs/imgs/builtin/advancement/requirements.png)

> Définir les modalités de validation du progrès

L'idée derrière les exigences est simple, il s'agit de savoir avec quels critères les progrès seront validés.

Il est tout à fait possible de créer plusieurs façons de procéder. Par exemple, imaginons que nous ayons les critères `A` `B` et `C`

Je peux décider que le progrès sera atteint si le joueur réussit `A` et `B` & `B` et `C`

#### Récompenses

![](/docs/imgs/builtin/advancement/rewards.png)

> Définir les récompenses et les actions à mener en cas de succès

- `Expérience` `Optionnel` Les points d'expérience que le joueur recevra
- `Recettes` `Optionnel` Ajouter des recettes que le joueur recevra en récompense (il recevra le résultat des recettes mais ne les débloquera pas).
- `Tables de butin` `Optionnel` Ajouter des tables de butin que le joueur recevra en récompense
- `Fonction` `Optionnel` La fonction minecraft qui sera exécutée
