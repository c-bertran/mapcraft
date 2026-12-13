---
title: "Page d'accueil"
description: "Page principale de la documentation de mapcraft"
---

## Qu'est-ce que Mapcraft ?

Mapcraft est une application de bureau gratuite pour créer des cartes d’aventure dans Minecraft Java. Elle gère les packs de données et de ressources de votre monde sans mod.

## Installation

Mapcraft est disponible sur les trois principaux systèmes d'exploitation. Allez sur la [page de téléchargement](/fr/download/) pour obtenir le fichier d'installation correspondant à votre système.

## Obtenir de l'aide

Vous avez un problème lors de l'utilisation ? Voici quelques liens vers des sites à consulter :

- Si vous avez besoin d’aide sur une fonctionnalité, le [serveur Discord](https://discord.gg/PMEFsW3ac9) est un excellent moyen d'obtenir des conseils.
- Si vous pensez que vous rencontrez un problème avec Mapcraft, vérifier [le suivi des tickets](https://github.com/mapcraft-app/mapcraft/issues) pour voir si un problème existant correspond au vôtre. Si ce n'est pas le cas, n'hésitez pas à remplir un modèle de rapport de bogue et à le soumettre.

## Pourquoi l'avoir créé ?

Mapcraft est ma réponse à plusieurs problèmes que j'ai rencontrés lors de la création de mes cartes.

J'ai par le passé développé des cartes qui pour certaines avaient dépassé plusieurs milliers de téléchargements. Et en tant que créateur, j'ai toujours trouvé que rien n'était fait pour me simplifier la vie. Les api de Minecraft changeaient sans cesse, les commandes et les formats de données étaient modifiés très souvent ce qui rendait le développement long complexe et fastidieux.

J'étais aussi fatigué de devoir faire des calculs à la main pour mes cinématiques, mes lancements de projectiles ou encore mes systèmes de sauvegarde...

Pour me simplifier la vie, j'ai commencé à développer une liste de fonctions spécialisées. Les premières étaient pour faire des maths, puis sont venus la téléportation instantanée via des variables, les systèmes de sauvegarde automatique, les calculs de trajectoire et bien d'autres choses encore.

Mais certaines choses me gênaient encore, même si je gagnais du temps, je pensais qu'il était possible de faire tout cela via un logiciel externe connecté au jeu. J'ai eu l'idée de lire le log du jeu pour détecter les commandes à l'intérieur afin d'éviter d'avoir à installer un mod et de compliquer le développement.

La première version était un petit logiciel développé en C qui affichait les commandes et les analysait, il était très simple mais prouvait que l'idée était bonne.

Puis j'ai dû choisir la stack technique, et malheureusement je n'avais pas beaucoup de choix. Je pouvais faire du C++ natif, mais cela impliquait un logiciel pour chaque plateforme, ce qui était donc trop lourd.

Flutter a également été envisagé, mais n'était malheureusement pas adapté au projet. Electron était le choix le plus logique, il me permettait d'avoir la même base de développement pour les trois OS choisis, Windows, Mac et Linux.

J'ai ajouté petit à petit toutes les fonctionnalités dont j'avais besoin personnellement, mais sans réel objectif de le rendre public.

Le premier vrai projet réalisé avec Mapcraft est un mini serveur de jeu avec :

- un mini-golf de 21 trous avec des musiques personnalisées, des cinématiques, plusieurs machines (comme l'extracteur de balles, le lanceur de balles, le canot pneumatique, ...) ainsi que des modes compétitifs et des points de sauvegarde
- un jeu de tir au pigeon avec des cibles personnalisées
- un jeu de morpion
- une mini aventure

Toutes les commandes du serveur ont également été gérées par Mapcraft, y compris les commandes d'accueil, les options et les différents messages lorsque l'utilisateur se connecte, ainsi que diverses autres petites choses.

Ce projet était une sorte de test en conditions réelles, qui m'a permis d'optimiser au maximum la bibliothèque.

Plus tard, un de mes amis, en regardant le résultat, m'a dit que beaucoup de gens pourraient aussi l'utiliser. Après avoir beaucoup réfléchi et aimé l'idée, Mapcraft est devenu gratuit et open-source pour le plus grand plaisir des mapmakers.

## Comment ça fonctionne ?

Beaucoup de gens me demandent comment fonctionne Mapcraft. Voici donc une petite explication

- Mapcraft installe les packs de données dans le monde sélectionné et les packs de ressources dans le dossier `resourcepacks` de Minecraft.
- L’application génère les fichiers de la carte à partir de vos modifications.
- Elle lit `latest.log` pour détecter les commandes `/mapcraft` dans le chat.

![Mapcraft et Minecraft partagent le monde sélectionné, son pack de ressources et le journal du jeu.](/docs/imgs/diagram.png)
