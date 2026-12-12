# Reste à faire

## Publication
- [ ] Générer la clé de mise à jour (`tauri signer generate`), la sauvegarder hors ligne, remplacer `REPLACE_WITH_PUBLIC_KEY` dans `app/src-tauri/tauri.conf.json`, ajouter les secrets GitHub
- [ ] Construire l'installeur Windows, publier `v2.0.0-beta.1`, vérifier la mise à jour auto vers beta.2 (Windows, macOS, Linux)
- [ ] Dernière mise à jour v1 (ou JSON statique) qui renvoie vers la v2, puis arrêter `mapcraft-back`, Postgres et le mail
- [ ] Déployer le site

## Code
- [ ] Son : disques et jukebox (`jukebox_song`)
- [ ] Son : contrôle et normalisation du volume à l'import
- [ ] Son : `say` affiche la réplique pendant toute sa durée (aujourd'hui une seule fois)
- [ ] Son : `music/pop` reprend la piste en cours (aujourd'hui la première)
- [ ] Son : zones de musique éditées sur la carte (aujourd'hui un tableau)
- [ ] Cinématique : menu en jeu sur les points d'acteur (comme les points caméra)
- [ ] Cinématique : import Blockbench `.bbmodel` pour les rigs
- [ ] Cinématique : poses d'armor stand lissées
- [ ] Flux : nœud *Séquence*
- [ ] Recettes : ingrédients en liste (aujourd'hui seul le premier est gardé)
- [ ] Éditeur de fonctions : coloration syntaxique
- [ ] Test de démarrage aussi en 26.3 (`boot-test.sh` ne teste que 26.4)

## Docs
- [ ] Site : `datapack/target-block.md` (en + fr) cite `mapcraft:built_in/targeted_block`, qui est dans le pack éditeur

## Vérifications en jeu
- [ ] Passe complète de `TESTING.md`
- [ ] Caméra lisse (`item_display` + `teleport_duration`)
- [ ] Cinématique : annulation, `play_from`, menu des points, dialogues, sons, rigs et visage
- [ ] Son : fichier encodé par l'app, lecture `.ogg` sur macOS
- [ ] Export d'une carte de 500 Mo chargée dans le jeu
