---
title: "Cinématiques"
description: "Créer des trajectoires de caméra, des acteurs et des événements sur une timeline"
---

Créez et sélectionnez une cinématique dans la liste à gauche. Au centre se trouvent une carte vue de dessus et une timeline ; l'inspecteur à droite modifie la sélection. Faites glisser les séparateurs pour redimensionner les panneaux. Les modifications sont enregistrées automatiquement.

## Caméra et timeline

Ajoutez des clés de caméra à la tête de lecture avec le bouton **+** de la ligne caméra ou la touche **K**. Sélectionnez une clé sur la carte ou la timeline pour modifier son temps, sa position, sa rotation et sa transition dans l'inspecteur. Le temps est exprimé en secondes ; la dernière clé de caméra détermine la durée. Faites glisser une clé pour la déplacer dans le temps, par pas d'un tick Minecraft (0,05 s). La transition d'une clé règle le déplacement vers la clé suivante.

Activez **Coupe** sur une clé de caméra pour commencer un nouveau plan : la caméra reste sur la clé précédente jusqu'à cet instant, puis saute à la clé de coupe. **Trajet lissé** courbe la trajectoire de la caméra à l'intérieur de chaque plan.

Cliquez ou faites glisser sur la règle pour déplacer la tête de lecture. Utilisez **Espace** ou le bouton de lecture pour prévisualiser la trajectoire, et **Suppr** pour retirer une clé, un acteur ou un événement sélectionné. Zoomez avec les boutons − / + ou Ctrl + molette. La prévisualisation se fait dans l'éditeur. Annuler et Rétablir sont dans la barre d’outils, avec **Ctrl+Z** et **Ctrl+Maj+Z** ou **Ctrl+Y**. **Jouer en jeu** et **Jouer depuis la tête de lecture en jeu** enregistrent la carte et demandent au jeu de lancer la cinématique (depuis la tête de lecture pour le second) au prochain chargement des packs : rechargez en jeu avec le bouton Reload de l'interface ou `/reload`. La demande ne s'exécute qu'une fois, pour le joueur indiqué dans les options, ou pour tous ceux en créatif ou en spectateur si aucun n'est indiqué. La commande correspondante est aussi copiée dans le presse-papiers.

Pour utiliser votre position en jeu, sélectionnez une clé puis choisissez **Prendre ma position en jeu** dans l'inspecteur. Le prochain point envoyé depuis l'outil de cinématique remplace la position et la rotation de cette clé ; **Échap** annule l'attente. Si aucune clé n'est armée, le prochain point en jeu ajoute une clé à la tête de lecture sur la piste sélectionnée.

## Acteurs

Ajoutez un acteur depuis la ligne **Acteurs**, puis sélectionnez-le pour choisir son type d'entité et ajouter des clés. Les positions des acteurs correspondent aux pieds de l'entité ; celles de la caméra sont à hauteur des yeux. Tout type d'entité est accepté, sauf un joueur. Les données d'entité facultatives doivent former un composé SNBT, par exemple {CustomName:'"Garde"'}.

Par défaut, un acteur est présent pendant toute la cinématique, ce que montre une barre de présence en pointillés. Activez **Présence personnalisée** pour régler le début et la fin ; « end » désigne la fin de la cinématique. Un acteur apparaît au plus tôt à sa première clé et conserve sa dernière position jusqu'à la fin de sa présence. L'inspecteur règle aussi l'IA, le silence, l'invulnérabilité et la gravité.

Les acteurs doivent apparaître dans un chunk chargé. Gardez-les près de la caméra, dans la distance de vue des spectateurs : un acteur dont le chunk d'apparition est déchargé est ignoré.

### États

Sous chaque acteur de la timeline, une ligne **États** possède un bouton **+**. Un état est un temps et un composé SNBT. À ce tick, le pack généré exécute `data merge entity @s <data>` sur l'acteur, depuis la caméra de la cinématique, en sélectionnant l'acteur de cette instance par ses scores.

Les données doivent être un composé `{…}` et ne doivent pas définir `Tags`, `Pos`, `Rotation` ni `UUID` : elles retireraient l'étiquette de l'acteur ou lutteraient contre la téléportation à chaque tick. Sinon, l'app refuse le fichier. Un état situé hors de la présence de l'acteur (de/à) est ignoré, avec une ligne de commentaire dans la fonction `each` générée. **Prévisualiser depuis un temps** (`play_from`) rejoue les ticks précédents : l'acteur affiche donc le dernier état situé à ce temps ou avant. Annuler et rétablir couvrent les états comme toute autre modification.

| Usage | Données de l'état | Testé |
| --- | --- | --- |
| Pose d'armor stand | `{Pose:{RightArm:[-90f,0f,0f]}}` | Oui, sur un serveur 26.3 |
| Objet tenu ou armure | `{equipment:{mainhand:{id:"minecraft:bell",count:1}}}` | Non |
| Pose de mannequin | `{pose:"crouching"}` | Non |
| Tête qui parle | `{item:{id:"minecraft:paper",count:1,components:{"minecraft:item_model":"mymap:face/open"}}}` | Non |

- **Pose d'armor stand** : les valeurs sont en degrés pour `Head`, `Body`, `LeftArm`, `RightArm`, `LeftLeg` et `RightLeg`. Donnez à l'acteur `{ShowArms:1b}` dans ses données. La pose est appliquée sur un serveur ; on n'a pas encore vérifié si le client la montre d'un coup ou en glissant. Attendez-vous à un saut : un état, un saut.
- **Objet tenu ou armure** : les emplacements sont `head`, `chest`, `legs`, `feet`, `mainhand`, `offhand`, `body` et `saddle`. Cela se charge sur le serveur dans la map d'exemple, mais n'a pas encore été testé en jeu.
- **Pose de mannequin** : à utiliser sur un acteur `minecraft:mannequin`. Les poses sont `standing`, `crouching`, `swimming`, `fall_flying` et `sleeping`.
- **Tête qui parle** : utilisez un acteur `item_display` dont l'objet utilise votre propre modèle du resource pack, avec un état par forme de bouche. Mapcraft ne fournit aucun modèle ; `mymap:face/open` est une définition de modèle d'objet dans `assets/mymap/items/face/open.json` de votre pack.

### Visage

Sur un acteur `item_display`, une ligne **Visage** apparaît sous **États**. Réglez d'abord l'objet dans les données de l'acteur, par exemple `{item:{id:"minecraft:paper",count:1}}`. Le visage change le composant `minecraft:item_model` de l'objet avec `data merge` aux bons ticks. Cliquez sur le nom de la ligne pour modifier le visage ; **+** ajoute une clé de visage (un temps et un id de modèle) à la tête de lecture. De discrètes barres « lèvres » montrent les répliques que cet acteur prononce.

- **Clignement toutes les** : secondes entre deux clignements, 0 = désactivé. Un clignement dure 3 ticks avec le modèle yeux fermés, avec une petite variation fixe pour ne pas être métronomique ; elle est identique à chaque génération. Il faut les modèles **Yeux** (ouvert, fermé). Pas de clignement pendant une réplique, car un seul modèle est affiché à la fois.
- **Lèvres** : modèles fermé, ouvert et large. Pendant chaque réplique dont l'**Acteur qui parle** est cet acteur, la bouche suit les lettres du texte : `a` et `o` sont larges, `e`, `i`, `u` et `y` sont ouvertes, les autres lettres et les espaces sont fermés. Les formes sont réparties sur la durée de la réplique, au moins 2 ticks chacune, puis la bouche se ferme. Les accents se lisent comme leur lettre de base : le français et l'anglais se comportent donc de la même façon. Cela donne l'impression de « parler », pas une synchronisation labiale.
- **Clés de visage** : une clé l'emporte toujours sur un clignement ou une forme de lèvres au même tick, et reste jusqu'au changement suivant.

Mapcraft ne fournit aucun modèle de visage. Dans votre resource pack, créez une définition de modèle d'objet par forme, `assets/<ns>/items/<chemin>.json`, de type `minecraft:model` pointant vers votre modèle, plus le JSON de ce modèle et sa texture. Pour `mymap:face/open`, `assets/mymap/items/face/open.json` contient :

~~~json
{"model":{"type":"minecraft:model","model":"mymap:item/face/open"}}
~~~

L'ensemble attendu est `closed`, `open` et `wide` pour la bouche, `eyes` et `eyes_closed` pour les yeux ; n'importe quels ids conviennent, ce sont les valeurs par défaut proposées par le formulaire. Le plus simple est un modèle par forme couvrant tout le visage : les yeux et la bouche partagent un seul modèle à la fois.

Le serveur accepte le changement et conserve l'objet (test de démarrage sur 26.3). Pas encore testé en jeu : l'aspect du changement (instantané, sans scintillement) et la vitesse à laquelle les lèvres se lisent. Sur un acteur à rig (voir Rigs plus bas), le visage agit sur ses parties **Objet** : chaque entrée de visage choisit une partie. Les yeux et la bouche peuvent être des parties séparées : le clignement continue alors pendant une réplique quand ils sont sur des parties différentes.

### Rigs

Un rig est un ensemble de parties (blocs ou objets) qui bougent ensemble comme un seul personnage, pilotées par des os. Cliquez sur **Rigs** dans la barre d'outils du séquenceur pour ouvrir le dialogue. À gauche, la liste des rigs : ajoutez, renommez ou supprimez un rig (un rig utilisé par un acteur ne peut pas être supprimé). À droite, un tableau de ses **Parties** :

- **Id** : lettres minuscules, chiffres et `_`.
- **Parent** : une autre partie, ou aucune. Les enfants suivent leur parent.
- **Type** : **Bloc** est un bloc vanilla (un `block_display`, sans asset). **Objet** est un id d'objet avec un **Modèle d'objet** facultatif de votre resource pack (un `item_display`).
- **Pivot**, **Décalage** et **Échelle** : x y z, en blocs. Le repère du rig place les pieds en 0 0 0, face à +Z. Au repos, le coin inférieur du modèle d'une partie se trouve à pivot + décalage, avec l'échelle indiquée.

Renommer une partie met à jour les acteurs qui l'utilisent.

Sur un acteur, choisissez le rig dans la liste **Rig**. L'entité de l'acteur est alors remplacée par un `item_display` invisible qui porte les parties comme passagers : elles suivent sa position et son orientation (yaw).

Sous l'acteur, une ligne **Os** contient les clés. Une clé d'os est un temps, une partie, une **Rotation** rx / ry / rz en degrés (appliquée en Z, puis X, puis Y, autour du pivot de la partie ; les enfants suivent leur parent) et la façon de rejoindre la clé suivante. Le générateur échantillonne les os tous les 4 ticks et laisse le client interpoler entre les échantillons (`interpolation_duration` 4) : une partie au bout d'une longue chaîne se déplace donc sur une corde entre deux échantillons, pas exactement sur l'arc. Seules les parties qui bougent reçoivent une commande. La vue 3D montre chaque partie sous forme de boîte à la tête de lecture.

Les parties sont retirées avec l'acteur : à la fin de sa présence, à la fin de la cinématique ou lors du nettoyage.

Les parties en bloc n'ont besoin d'aucun asset. Les parties en objet avec un modèle ont besoin de votre resource pack (`assets/<ns>/items/<chemin>.json`, comme pour les visages). Mapcraft ne fournit aucun modèle de rig et n'importe pas les fichiers Blockbench. La map d'exemple contient un golem tout en blocs qui agite un bras.

Testé sur un serveur 26.3 : les parties suivent l'acteur et sont retirées avec lui. Vu en jeu (sonde) : les parties glissent et tournent avec la racine. Pas encore testé en jeu : le timing de l'interpolation des os (`start_interpolation`), l'alignement des parties en objet (elles utilisent le mode d'affichage `none`) et l'aspect d'un bras qui s'agite.

## Événements

Ajoutez un événement sous **Événements**, puis sélectionnez **Une fois** ou **À chaque tick**. Un événement répété s'exécute de son début à sa fin incluse ; sa fin peut être « end ». Les événements placés après la dernière clé de caméra ne s'exécutent pas.

Chaque événement exécute une commande en ligne ou un fichier mcfunction ouvert avec **Ouvrir dans l'éditeur**. Saisissez une commande sur une seule ligne, sans barre oblique initiale. Les commandes et fonctions s'exécutent en tant que chaque spectateur. Les événements fixes **start**, **during** et **end** proposent les mêmes choix : ils s'exécutent respectivement quand un spectateur commence, à chaque tick et quand ce spectateur quitte la cinématique. Leur temps est fixe et ils ne peuvent pas être supprimés.

Les fichiers modifiables sont `start.mcfunction`, `during.mcfunction`, `end.mcfunction` et `event/<id>.mcfunction` dans le dossier map-data de la cinématique. Ils sont conservés lors de la régénération. La suppression d'un événement laisse son fichier sur le disque.

## Dialogue

Ajoutez une réplique sous **Dialogue** pour afficher du texte aux spectateurs. Faites glisser sa barre pour la déplacer, ou son bord droit pour changer sa durée ; les deux s’alignent sur un tick. Dans l’inspecteur, réglez un locuteur facultatif (affiché avant le texte, sous la forme `Nom : texte`), un **Acteur qui parle** facultatif (l’acteur dont les lèvres bougent, voir Visage plus haut), le texte (les retours à la ligne deviennent des espaces), l’heure de départ, la durée et l’affichage :

- **Barre d’action** : répété à chaque tick pendant la durée.
- **Titre** : le locuteur est le titre et le texte est le sous-titre, affichés pendant la durée (avec un fondu de 0,25 s à l’entrée et à la sortie).
- **Chat** : un message dans le chat à l’heure de départ.

Les guillemets et les antislashs du texte sont échappés pour vous. Les répliques après la dernière clé de caméra ne sont pas affichées.

## Sons

Ajoutez un son sous **Sons** pour le jouer à un moment donné ; son repère est un simple point sur la ligne de temps, sans durée. Faites-le glisser pour le déplacer, aligné sur un tick. Dans l’inspecteur, réglez l’évènement sonore (par exemple `minecraft:entity.villager.ambient` ; les ids du resource pack de la map fonctionnent aussi), l’heure, la source (la catégorie du curseur de volume), le volume et la hauteur (0,5 à 2).

- **Caméra** : chaque spectateur entend le son à sa propre position.
- **Un acteur** : le son vient de la position de cet acteur à ce moment. Si l’acteur n’est pas présent à ce tick (pas encore apparu, ou déjà parti), le son est ignoré.

Les sons après la dernière clé de caméra ne sont pas joués.

## Vue 3D

Choisissez **Vue 3D** au-dessus de la carte pour voir le monde, la trajectoire de la caméra, les trajectoires des acteurs et leurs clés. Sélectionnez une clé ou un acteur dans la vue pour le modifier. Faites glisser pour tourner, avec le bouton droit ou Maj pour déplacer la vue, et utilisez la molette pour zoomer. Cliquez dans la vue puis utilisez les touches physiques W/A/S/D pour vous déplacer horizontalement et Q/E pour monter ou descendre. Choisissez **Vue 2D** pour revenir à la carte.

Vous pouvez aussi modifier les clés dans la vue 3D. Faites glisser une clé de caméra ou d'acteur pour la déplacer horizontalement à sa hauteur ; maintenez **Alt** pendant le glissement pour changer sa hauteur. Double-cliquez sur le terrain pour ajouter une clé à la tête de lecture sur la piste sélectionnée (la caméra, ou l'acteur sélectionné) : les clés d'acteur se posent sur le bloc, les clés de caméra se placent à hauteur des yeux au-dessus. Pour cadrer un plan, sélectionnez une clé de caméra, déplacez la vue, puis choisissez **Clé depuis la vue** pour enregistrer la position et l'angle de la vue dans cette clé.

Utilisez **Vue caméra** pour regarder depuis la caméra de la cinématique à la tête de lecture ; déplacer la vue quitte cet aperçu. La vue 3D lit l'Overworld dans les fichiers de région sauvegardés. Si le monde a changé, sauvegardez-le dans Minecraft (en solo, ouvrez le menu pause avec **Échap**), puis choisissez **Actualiser** dans l'éditeur.

## Relief

Activez **Relief** au-dessus de la carte pour afficher la surface lue dans les fichiers de région du monde. Elle couvre 48 blocs de chaque côté des trajets de la caméra et des acteurs, quelle que soit leur longueur, et utilise actuellement l'Overworld. Les fichiers sur le disque peuvent être en retard sur le jeu : en solo, ouvrez le menu pause avec **Échap** pour sauvegarder, puis utilisez **Actualiser** dans l'éditeur.

## Modifier les clés en jeu

Avec l'édition activée en jeu, chaque clé de caméra affiche une étiquette (numéro et temps). Faites un clic droit sur une étiquette pour ouvrir un dialogue : **Supprimer ce point**, **Le déplacer à ma position** (vos yeux et votre rotation), **Me téléporter dessus** ou **Prévisualiser depuis ici** (lit la cinématique à partir du temps de cette clé). La suppression et le déplacement sont écrits dans la carte par l'app ; rechargez en jeu (bouton Reload du GUI ou `/reload`) pour les voir. Si la clé a changé dans l'app depuis l'affichage du calque, l'app refuse la modification.

## Fin et lecture en jeu

Dans les options de la cinématique, choisissez si le spectateur retourne à sa position d'origine, reste à la dernière position de la caméra ou rejoint une position donnée. Une position de fin donnée correspond aux pieds du joueur.

Exécutez la fonction de lecture en tant que chaque joueur qui doit regarder, en remplaçant l'identifiant :

~~~mcfunction
execute as @a[distance=..10] run function mapcraft:cutscene/play {id:1}
~~~

Pour démarrer à un tick donné plutôt qu'au début, utilisez play_from. La caméra et les acteurs sont aussitôt à cette image, les acteurs dont la présence s'est terminée avant n'apparaissent pas, les événements antérieurs sont ignorés et ceux qui couvrent ce tick démarrent immédiatement. Un tick négatif vaut 0, et un tick après la fin termine la lecture aussitôt. Chaque appel a sa propre caméra : les joueurs ne la partagent pas :

~~~mcfunction
execute as @a[distance=..10] run function mapcraft:cutscene/play_from {id:1,t:100}
~~~

Les joueurs qui lancent la même cinématique au même tick partagent une caméra. Ils sont spectateurs pendant la lecture et leur mode de jeu précédent est restauré à leur sortie. Exécutez la fonction suivante en tant que spectateur pour arrêter la cinématique pour ce joueur. Si personne d'autre ne regarde cette lecture, elle se termine aussitôt, avec sa caméra et ses acteurs :

~~~mcfunction
function mapcraft:cutscene/stop
~~~
