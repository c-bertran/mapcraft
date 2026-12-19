---
title: "Bloc visé"
description: "Lisez les coordonnées du bloc visé par chaque joueur avec le pack éditeur de Mapcraft."
---

<span id="bloc-visé"></span>Cette fonction appartient au **pack éditeur**. Mapcraft l’exclut de la [carte exportée](/fr/build/).

## Modèle

```mcfunction
function mapcraft-editor:built_in/targeted_block/main
```

### Paramètres

La fonction enregistre trois scores pour chaque joueur qui vise un bloc.

1. `MC_PlayerTargetX` Position X du bloc
2. `MC_PlayerTargetY` Position Y du bloc
3. `MC_PlayerTargetZ` Position Z du bloc

### Dans quel cas est-ce utile ?

Ces coordonnées permettent de vérifier quel bloc un joueur vise pendant la création d’une carte.

## Utilisation

Appelez la fonction une seule fois. Elle suit le regard de chaque joueur depuis ses yeux, par pas d’un bloc. Elle ignore les blocs du tag `#mapcraft-editor:air` et enregistre le premier autre bloc rencontré.

## Exemple

Mettez à jour les coordonnées et lisez la coordonnée X pour le joueur le plus proche.

```mcfunction
function mapcraft-editor:built_in/targeted_block/main
scoreboard players get @p MC_PlayerTargetX
```
