---
title: "Page d'accueil"
description: "Page principale de la documentation de mapcraft"
---

## Qu'est-ce que Mapcraft ?

Mapcraft est un ensemble composé d'un logiciel, d'un resourcepack et d'un datapack. Agissant comme une boîte à outils géante, Mapcraft augmente sans configuration les possibilités des mapmakers. Son grand avantage est sa simplicité, toutes les modifications apportées par le logiciel sont directement appliquées à votre monde, et vice versa.

Mapcraft étant en cours de développement et toujours en *beta*, il est toujours possible de rencontrer des bugs. Néanmoins, la plupart du temps, il fonctionnera sans réel problème

## Installation

Mapcraft est disponible sur les trois principaux systèmes d'exploitation. Allez sur la page de téléchargement pour obtenir le fichier d'installation correspondant à votre système.

## Obtenir de l'aide

Vous avez un problème lors de l'utilisation ? Voici quelques liens vers des sites à consulter :

- Si vous avez besoin d'aide, le [serveur Discord](https://discord.gg/PMEFsW3ac9) est un excellent moyen d'obtenir des conseils.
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

- Mapcraft se connecte à votre monde
- Installation du datapack et du resource pack dans votre monde, rendant les outils de développement accessibles dans le jeu
- Création du resourcepack et du datapack contenant tout le contenu qui sera créé
- Lecture en direct du fichier journal du jeu, permettant à Mapcraft de lire le chat et de détecter les commandes shell qui y sont envoyées.

![](/docs/imgs/diagram.png)
