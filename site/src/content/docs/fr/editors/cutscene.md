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

Pour que le système d'ajout de points fonctionne, il faut qu'une scène soit sélectionnée.

![](/docs/imgs/builtin/cutscene/list.png)

### Ajouter un point

`En jeu`

![](/docs/imgs/builtin/cutscene/add_point.png)

Sélectionnez le curseur et cliquez sur le bouton [Ajouter]. Votre position et votre orientation serviront de point de repère pour votre point.

Si, comme prévu, votre logiciel est ouvert et qu'une cinématique est sélectionnée, le point sera automatiquement ajouté..

### Supprimer un point

`Dans le logiciel`

Choisissez le point et cliquez sur le bouton  .

### Définir la transition

`Dans le logiciel`

Il existe 5 types de transitions [(basé sur les courbes de Bézier)](https://fr.wikipedia.org/wiki/Courbe_de_B%C3%A9zier) :

|  |  |
| --- | --- |
| linear | La transition est constante `default` |
| ease | La transition commence lentement, s'accélère brusquement, puis ralentit progressivement vers la fin. |
| ease-in | La transition commence lentement, s'accélère progressivement jusqu'à la fin, où elle s'arrête brusquement. |
| ease-out | La transition commence brusquement, puis ralentit progressivement vers la fin. |
| ease-in-out | La transition commence lentement, s'accélère, puis ralentit vers la fin. |

## Option

En haut de la liste des points, vous trouverez différentes informations :

- `a gauche` Le nom
- `au milieu` La durée totale
- `a droite` Deux groupes de boutons : Groupe d'édition Générer et sauvegarder
  - Modifier le fichier mcfunction exécuté au démarrage de la cinématique ![](/docs/imgs/builtin/cutscene/cutscene_start.png)
  - Modifier le fichier mcfunction exécuté lors de l'arrêt de la cinématique ![](/docs/imgs/builtin/cutscene/cutscene_end.png)
  - Ouvre une fenêtre permettant de modifier les options suivantes : ![](/docs/imgs/builtin/cutscene/option.png)
    - `Nom` Nom de la cinématique
    - `Description` Description de la cinématique
    - `Position de l'entité finale` La fin de la cinématique peut se faire de trois manières différentes et vous pouvez choisir celle que vous voulez.
  - La cinématique en cours est sauvegardée automatiquement toutes les cinq minutes environ, ou dès que vous quittez l'édition. Cependant, vous pouvez lancer une sauvegarde manuellement en cliquant sur ce bouton.
  - Pour générer les fichiers mcfunction pour la cinématique en cours, il est obligatoire de cliquer sur ce bouton. En effet pour des cinématiques complexes la génération peut être assez longue et il est donc préférable pour une question de performance de ne pas le faire trop souvent.

## Suppression

![](/docs/imgs/builtin/cutscene/main_select.png)

Sélectionnez une cinématique dans la liste et faites glisser la souris pour la supprimer.

## Jouer une cinématique

Pour qu'une entité suive le chemin créé pour une cinématique, il est nécessaire d'avoir deux tags :

- `cutscene` qui permet à l'entité de lancer une cinématique.
- `cutscene_id` qui, lorsqu'elle est ajoutée à l'entité, lance la cinématique correspondante. Celle-ci est lancée immédiatement après son ajout. Ce tag est affiché dans la liste des cinématiques à côté de l'icône du hashtag.

#### Example

```mcfunction
code
```
