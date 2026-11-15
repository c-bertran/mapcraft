---
title: "Bloc visé"
description: "Permet de récupéré instantanément et peu importe la distance le bloc visé par le joueur"
---

## Bloc visé

> Permet de récupéré instantanément et peu importe la distance le bloc visé par le joueur

## Modèle

```mcfunction
function mapcraft:built_in/targeted_block/main
```

### Paramètres

1. `MC_PlayerTargetX` Position X du bloc
2. `MC_PlayerTargetY` Position Y du bloc
3. `MC_PlayerTargetZ` Position Z du bloc

### Dans quel cas est-ce utile ?

- Vous souhaitez savoir dans quelle direction votre joueur regarde
- Vous souhaitez connaitre le bloc que le joueur vise précisément
- Vous créer un mini jeu nécessitant un organe de visée précis

## Utilisation

Appeler la fonction sur un joueur pour mettre à jour les paramètres qui lui sont liés

Tous les blocs sont pris en considération à l'exception de ceux de type air

## Exemple

1. Après exécution, les paramètres seront équivalents à la position du premier bloc atteint par la visée `execute as @e[type=minecraft:player] at @s run function mapcraft:built_in/targeted_block/main`
