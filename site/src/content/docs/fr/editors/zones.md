---
title: "Zones"
description: "Dessiner des boîtes dans le monde et réagir quand un joueur entre, sort ou reste dedans"
---

> Une zone est une ou plusieurs boîtes dans votre monde. Mapcraft regarde qui est dedans et déclenche les événements *entrée*, *sortie* et *dedans*.

Une zone ne fait rien seule. Ses événements servent aux [Flux](/fr/editors/flows/) (lancer une cinématique, changer un
drapeau…), aux zones de musique de l’éditeur [Son](/fr/editors/sound/), ou à vos propres fonctions.

## Une zone

- **Boîtes** : une ou plusieurs. Une pièce en L est une zone faite de deux boîtes. Chaque boîte a deux coins (X Y Z), tous deux inclus.
- **Détection** : *Corps* se déclenche quand la hitbox du joueur touche une boîte. *Pieds* se déclenche quand le bloc
  sous les pieds du joueur est dans une boîte.
- **Active au départ** : une zone désactivée ne déclenche rien. Un flux peut l’activer ou la désactiver plus tard. Désactiver
  une zone fait sortir les joueurs qui sont dedans : *entrée* et *sortie* alternent toujours.
- **Entités** : les joueurs sont toujours suivis. Cochez **Suivre aussi les entités** pour donner les mêmes événements aux
  mobs et aux objets (voir plus bas).

Les zones peuvent se chevaucher : chaque couple (joueur, zone) a son propre état.

## Événements

| Événement | Se déclenche |
|---|---|
| **entrée** | une fois, quand un joueur passe de dehors à dedans |
| **sortie** | une fois, quand un joueur passe de dedans à dehors (aussi après une téléportation, une mort, ou si la zone est désactivée) |
| **occupée** | quand le premier joueur entre (personne de vivant n’était dedans), juste avant son *entrée* |
| **vide** | quand le dernier joueur sort, juste après sa *sortie* |
| **dedans** | à chaque tick tant qu’un joueur est dedans |
| **une entité entre** / **une entité sort** | pareil pour une entité suivie (seulement sur une zone qui suit les entités) |

Pour les événements joueur, `@s` est le joueur. Pour les événements entité, `@s` est l’entité.

## Suivi des entités

La liste **Types d’entité** choisit les entités qui déclenchent les événements (`minecraft:zombie`, `minecraft:item`…).
Le **Tag** facultatif ne garde que les entités qui le portent.

Une **liste vide veut dire toutes les entités**, sauf les techniques (marqueurs, displays, interactions, nuages d’effet,
joueurs, acteurs de cinématique). Mapcraft affiche un avertissement : chacune de ces entités est testée à chaque tick,
objets et flèches compris. Préférez une liste de types.

## L’éditeur

- **Liste** à gauche : recherche par nom ou numéro, création et suppression d’une zone (avec annulation).
- **Vue** au centre : le relief en 2D avec les boîtes dessinées dessus (clic pour sélectionner, glisser pour déplacer,
  carré au coin pour redimensionner), ou la vue 3D : glisser un carré de coin redimensionne une boîte (Alt : sa hauteur),
  glisser le disque en dessous la déplace (Alt : monter ou descendre), double-cliquer le sol crée une zone.
- **Inspecteur** à droite : nom, détection, active au départ, boîtes (coins, taille, ajout, suppression), entités, et
  **Utilisée par** (les zones de musique qui suivent la zone).

## En jeu

Avec le pack d’édition de Mapcraft, les boîtes sont dessinées dans le monde autour de vous (bleues si actives, dorées si
désactivées), avec une étiquette : nom, numéro et état. Cliquez sur l’étiquette pour ouvrir une boîte de dialogue :

*Activer*, *Désactiver*, *Modifier la boîte 1*, *Ajouter une boîte*, *Se téléporter dedans*, *Ouvrir dans Mapcraft*, *Supprimer la zone*.

L’app écrit ces modifications dans la carte ; rechargez en jeu (bouton Reload du GUI ou `/reload`) pour les voir.

## Données générées

Pour une zone `<id>`, dans `mapcraft-data` :

- `function/zone/<id>/` contient `test`, `enter`, `exit`, `enable`, `disable` (et `track`, `entity_enter`, `entity_exit` avec le suivi des entités). `zone/tick` teste chaque joueur ; une zone loin du joueur est ignorée.
- Un joueur dedans porte le tag `mc.z.<id>` ; une entité suivie dedans porte `mc.ze.<id>`.
- Le scoreboard `MC_Zone` garde l’état des zones désactivées (`#off<id>`).
- Chaque événement est un **tag de fonction** que vos propres packs peuvent brancher. Pour ajouter une fonction à vous :

```json
// data/mapcraft-data/tags/function/on/zone/3/enter.json
{ "values": ["mamap:bonjour"] }
```

Les tags sont `#mapcraft-data:on/zone/<id>/enter`, `…/exit`, `…/occupied`, `…/empty`, `…/inside`, et `…/entity_enter`, `…/entity_exit` pour une
zone qui suit les entités. La fonction s’exécute en tant que le joueur (ou l’entité), à sa position. Mapcraft écrit
lui-même ces fichiers à chaque génération : mettez votre branchement dans votre propre pack (avec `"replace": false`, la
valeur par défaut).
