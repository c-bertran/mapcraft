---
title: "Cinématique"
description: "Créer des cinématiques de façon simple et professionnel"
---

## Cinématique

> Créer des cinématiques de façon simple et professionnel

![](/docs/imgs/builtin/cutscene/list.png)

## Sélection

![](/docs/imgs/builtin/cutscene/main_select.png)

Pour sélectionner une cinématique, ouvrez le menu en cliquant sur le bouton en haut à gauche de la fenêtre.

![](/docs/imgs/builtin/cutscene/menu.png)

Dans la liste, sélectionnez la scène que vous souhaitez modifier. La scène sélectionnée aura un fond gris.

## Création

![](/docs/imgs/builtin/cutscene/create_modal.png)

Pour créer une nouvelle scène, cliquez sur le bouton `+` en haut du menu. Cela ouvrira une fenêtre modale dans laquelle il vous suffira d'indiquer le nom que vous souhaitez lui donner. Celui-ci sera modifiable ultérieurement.

## Modification

Les points de la caméra s'ajoutent à la cinématique sélectionnée.

![](/docs/imgs/builtin/cutscene/list.png)

### Ajouter un point

`En jeu`

![](/docs/imgs/builtin/cutscene/add_point.png)

Prenez le curseur, ouvrez l'onglet cinématique et cliquez sur [Ajouter]. La position de vos yeux et la direction de votre regard deviennent le nouveau point, placé une seconde après le dernier. Le logiciel l'enregistre aussitôt et le jeu se recharge pour l'afficher.

### Supprimer un point

`Dans le logiciel`

Cliquez sur le bouton de suppression de sa ligne.

### Temps et transition

`Dans le logiciel`

Chaque point a un temps : le nombre de secondes depuis le début de la cinématique où la caméra s'y trouve. La cinématique se termine au dernier point.

La transition d'un point donne la forme du trajet jusqu'au suivant. Il en existe 5 types [(basés sur les courbes de Bézier)](https://fr.wikipedia.org/wiki/Courbe_de_B%C3%A9zier) :

|  |  |
| --- | --- |
| linear | Vitesse constante `default` |
| ease | Commence lentement, s'accélère brusquement, puis ralentit progressivement vers la fin |
| ease-in | Commence lentement et s'accélère jusqu'à la fin, où elle s'arrête brusquement |
| ease-out | Commence brusquement, puis ralentit progressivement vers la fin |
| ease-in-out | Commence lentement, s'accélère, puis ralentit vers la fin |

## Options

En haut de la liste des points :

- `à gauche` le nom
- `au milieu` la durée totale
- `à droite` les boutons :
  - modifier le mcfunction exécuté par chaque spectateur au début ![](/docs/imgs/builtin/cutscene/cutscene_start.png), pendant (à chaque tick) et à la fin ![](/docs/imgs/builtin/cutscene/cutscene_end.png)
  - ouvrir les options ![](/docs/imgs/builtin/cutscene/option.png) :
    - `Nom` et `Description`
    - `Trajet lissé` la caméra suit une courbe qui passe par les points au lieu de lignes droites
    - `Fin de la cinématique` renvoyer le joueur à sa position de départ, le laisser au dernier point, ou le téléporter à une position
  - enregistrer : la cinématique est aussi enregistrée toutes les cinq minutes et quand vous quittez la page. L'enregistrement génère les fichiers que le jeu joue.

## Suppression

Cliquez sur le bouton de suppression à côté de la cinématique dans la liste.

## Jouer une cinématique

Exécutez cette fonction en tant que chaque joueur qui la regarde. La liste la copie quand vous sélectionnez une cinématique.

```mcfunction
execute as @a[distance=..10] run function mapcraft:cutscene/play {id:1}
```

Les joueurs qui lancent la même cinématique dans le même tick regardent la même caméra. Pendant la cinématique ils sont en mode spectateur ; à la fin, leur mode de jeu revient. `function mapcraft:cutscene/stop`, exécutée en tant qu'un joueur, la termine aussitôt pour lui.
