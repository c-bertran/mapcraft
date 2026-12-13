---
title: "Démarrage"
description: "Démarrer correctement Mapcraft"
---

## Manuel

### Sélection de la carte

Dans **Choisir un monde**, recherchez votre monde par nom et sélectionnez-le. S’il manque, cliquez sur **Changer de dossier**, choisissez le dossier Minecraft qui contient `saves`, puis cliquez sur **Actualiser**.

> **TODO capture** Sélection du monde avec le dossier Minecraft, le champ de recherche et la liste des mondes.

Mapcraft installe les packs à l’ouverture du monde. Si une fenêtre vous le propose, saisissez votre pseudo Minecraft pour ne détecter que vos propres commandes `/mapcraft`, ou choisissez **Tout détecter**.

### Option de la carte

Dans **Réglages → Général**, vérifiez la version de Minecraft Java visée (26.3 ou 26.4). Vous pouvez aussi y modifier la langue, le mode de couleur et les chemins des dossiers.

### Configuration dans le jeu

Ouvrez le même monde dans Minecraft avec la version visée. Si le monde était déjà ouvert, lancez `/reload`.

Pour obtenir le curseur de l’éditeur, activez les commandes et saisissez cette commande dans le chat.

```mcfunction
/function mapcraft_editor:tools/cursor
```
