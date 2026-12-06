---
title: "Son"
description: "Importer des sons, jouer la musique par zone, donner une voix aux dialogues"
---

> Tous les sons de votre map : musiques, ambiances, répliques, effets et sons d’interface.

Chaque son a un **chemin** (`sfx/door/open`) et un **type**. Le type choisit l’atelier où il apparaît et le curseur de
volume du jeu qu’il suit par défaut (musique → *Musique*, ambiance → *Ambiance*, voix → *Voix*, effet → *Blocs*,
interface → *Interface*).

## Importer

Cliquez sur **Importer** et déposez des fichiers audio (wav, mp3, flac, ogg). Minecraft ne lit que l’Ogg Vorbis : les
autres fichiers sont convertis. Options :

- **Mono** : requis pour un son placé dans le monde. Un son stéréo ne s’atténue pas avec la distance.
- **Couper les silences** et **Normaliser à -1 dB**.
- Les fichiers `pas_1`, `pas_2`… deviennent les **variantes** d’un même son : le jeu en tire une à chaque lecture,
  selon le poids.

Un fichier Ogg Vorbis sans option est copié tel quel.

## Onglets

- **Tous** : tous les sons dans un tableau. Recherchez, filtrez par type ou dossier, cochez plusieurs lignes pour changer
  leur type ou les déplacer.
- **Musique** : les listes (morceaux en séquence ou aléatoires, boucle, pause) et les **zones**. Une zone joue une musique
  et une ambiance tant qu’un joueur est dans une boîte de déclencheur ; là où des zones se chevauchent, la plus haute
  priorité gagne. *Au spawn* joue hors de toute zone.
- **Voix** : les répliques comme un script, par personnage ou par cinématique. Une réplique peut être écrite avant d’être
  enregistrée.
- **Effets**, **Ambiance**, **Interface** : des pads. Un clic joue une variante, comme le ferait le jeu.
- **Problèmes** : fichiers manquants, fichiers inutilisés, effets stéréo, répliques sans texte.

Le panneau de droite édite le son sélectionné : sous-titre, curseur de volume, boucle, portée, variantes, et où le son
est utilisé. Sa section **Commandes** donne les lignes à copier dans vos fonctions.

**Couper la musique vanilla** coupe les musiques de Minecraft sur votre map.

## En jeu

```mcfunction
function mapcraft:sound/play {sound:"sfx/door/open"}      # au joueur, sur le joueur
execute at @e[tag=bell] run function mapcraft:sound/emit {sound:"sfx/bell"}   # depuis un lieu
function mapcraft:sound/music/play {id:20}                # une musique ou une liste, tout de suite
function mapcraft:sound/music/queue {id:20}               # après le morceau en cours
function mapcraft:sound/areas/off                         # met en pause la musique des zones (un boss)
```

Aussi : `sound/stop`, `sound/stop_all`, `sound/say`, `sound/music/stop|next|push|pop`, `sound/ambience/play|stop`,
`sound/areas/on`. Toutes s’exécutent en tant que joueur.

## Cinématiques

Une ligne de dialogue peut prendre une **voix** : choisissez un son de voix, la ligne affiche son texte, le joue sur
l’acteur (ou sur la caméra) et dure le temps de l’enregistrement.
