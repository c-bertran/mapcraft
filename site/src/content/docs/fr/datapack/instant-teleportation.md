---
title: "Téléportation instantanée"
description: "Permet de téléporter instantanément un joueur à une position donnée"
---

## Téléportation instantanée

> Permet de téléporter instantanément un joueur à une position donnée

## Modèle

```mcfunction
function mapcraft:built_in/instant_tp/main
```

### Paramètres

1. `MC_PlayerX` Position X du joueur
2. `MC_PlayerY` Position Y du joueur
3. `MC_PlayerZ` Position Z du joueur
4. `MC_PlayerRx` Position Rx du joueur
5. `MC_PlayerRy` Position Ry du joueur

### Dans quel cas est-ce utile ?

- Vous générez des coordonnées via des variables et vous souhaitez téléporter le joueur dessus
- ous souhaitez créer une commande `home` pour votre serveur
- Vous créez des points de contrôle pour votre jeu

## Utilisation

Pour téléporter un joueur à la position souhaitée, il suffit de changer la valeur des variables ci-dessus à la valeur souhaitée avant la téléportation.

Appelez ensuite la fonction, le joueur sera immédiatement téléporté à la position indiquée.

La téléportation doit être effectuée immédiatement après la modification des variables (dans le même tick), sinon elles seront réinitialisées à leur état initial.

## Exemple

1. Le joueur sera téléporté après la modification aux coordonnées (21, 65, -174, 12, 45) `scoreboard players set @s MC_PlayerX 21<br/>scoreboard players set @s MC_PlayerY 65<br/>scoreboard players set @s MC_PlayerZ -174<br/>scoreboard players set @s MC_PlayerRx 12<br/>scoreboard players set @s MC_PlayerRy 45<br/>function mapcraft:built_in/instant_tp/main`
2. Si certaines variables ne sont pas modifiées, la position et l’orientation sur ces axes resteront identiques lors de la téléportation. En d’autres termes si le joueur est en (10, 20, 30, 0, 90), et que l’on modifie uniquement X, Y, Z and Rx, sa position future sera (51, 20, -78, 45, 90) `scoreboard players set @s MC_PlayerX 51<br/>scoreboard players set @s MC_PlayerZ -78<br/>scoreboard players set @s MC_PlayerRx 45<br/>function mapcraft:built_in/instant_tp/main`
