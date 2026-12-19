# Reste à faire

## Publication
- [x] Clé de mise à jour générée, clé publique dans `tauri.conf.json`, secrets GitHub en place
- [x] Construire l'installeur Windows, publier `v2.0.0-beta.1`, vérifier la mise à jour auto vers beta.2 (Windows, macOS, Linux)
- [x] Dernière mise à jour v1 (ou JSON statique) qui renvoie vers la v2, puis arrêter `mapcraft-back`, Postgres et le mail
- [x] Déployer le site

## Code
- [x] Son : disques et jukebox (`jukebox_song`)
- [x] Son : contrôle et normalisation du volume à l'import
- [x] Son : `say` affiche la réplique pendant toute sa durée (aujourd'hui une seule fois)
- [x] Son : `music/pop` reprend la piste en cours (aujourd'hui la première)
- [x] Son : zones de musique éditées sur la carte (aujourd'hui un tableau)
- [x] Cinématique : menu en jeu sur les points d'acteur (comme les points caméra)
- [x] Cinématique : import Blockbench `.bbmodel` pour les rigs
- [x] Cinématique : poses d'armor stand lissées
- [x] Flux : nœud *Séquence*
- [x] Recettes : ingrédients en liste (aujourd'hui seul le premier est gardé)
- [x] Éditeur de fonctions : coloration syntaxique
- [x] Test de démarrage aussi en 26.3 (`boot-test.sh` ne teste que 26.4)

## Docs
- [ ] Site : `datapack/target-block.md` (en + fr) cite `mapcraft:built_in/targeted_block`, qui est dans le pack éditeur

## Vérifications en jeu
- [ ] Passe complète de `TESTING.md`
- [ ] Caméra lisse (`item_display` + `teleport_duration`)
- [ ] Cinématique : annulation, `play_from`, menu des points, dialogues, sons, rigs et visage
- [ ] Son : fichier encodé par l'app, lecture `.ogg` sur macOS
- [x] Export d'une carte de 500 Mo chargée dans le jeu
