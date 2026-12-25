# Ce qui pourrait être supprimé (proposition du 21/12/2026)

FAIT le 21/12/2026 : les 8 lignes ont été supprimées avec le oui de Mika (17 318 fichiers, 19,4 Go). Détail fichier par fichier dans menage-20261221.log.

Environ 20 Go. Rien n'est supprimé sans le oui écrit de Mika.

| N° | Quoi | Go | Pourquoi c'est proposé | Ce qu'on perd |
|---|---|---|---|---|
| 1 | `trailer\montage_30s_1512\v2` | 5,1 | Images de travail de la version 30 s (1 568 PNG). La vidéo finale et le projet Vegas sont rangés ailleurs. | Pour refaire le rendu de la version 30 s, il faudrait recalculer ces images. |
| 2 | `trailer\montage_mika_1412\master_video.mov` et `V.npy` | 4,2 | Fichiers intermédiaires de la version Mika du 14/12. Le master fini (avec le son) est dans `1 - Vidéos finales`. | Pour refaire l'export du 14/12, il faudrait les recalculer. |
| 3 | `trailer\montage_coupes_1312` et `trailer\montage_essai_emotion_1312` | 3,2 | Essais de montage du 13/12, remplacés par la version du 14/12. | Seul le script qui a fabriqué la version du 14/12 les lit encore. |
| 4 | `trailer\5 - Ressources de fabrication\animatique` (vidéos, pas les notes) et `exercices` | 2,4 | Animatiques v2 à v6 et exercices d'animation de novembre, remplacés par les plans finaux. | Les brouillons de novembre. Les notes `.md` sont gardées. |
| 5 | `trailer\1 - Vidéos finales\POV armes\Anciennes versions` | 2,2 | Vidéos POV d'avant la V2. | Les anciennes versions de la vidéo POV. |
| 6 | `trailer\4 - Aperçus et contrôles\montage` | 1,3 | Aperçus de montage du 11/12, d'avant le trailer final. | D'anciens aperçus. |
| 7 | `trailer\2 - Projets Vegas\Rushs étalonnés (zip)` | 1,3 | Même contenu que `trailer\rushs_1412\plans` (52 fichiers de même taille). | Rien, c'est un doublon. |
| 8 | Petits restes : `trailer\6 - Références et archives\anciens fichiers divers`, `sauvegarde_scratchpad`, `tests` ; `trailer\5 - ...\test02` ; `Portraits de factions (anciens)` ; brouillons de la version 30 s ; `outils\tournage-zooms` ; `outils\tests-divers\test-pr49` ; `modpack\jars-test` ; les 3 anciens scripts de ménage de `outils\journaux-rangement` | 0,2 | Anciens essais et copies de secours déjà remplacés. | Rien d'utile. |

## Gros dossiers gardés (à trancher avec les fils concernés, pas proposés ici)
- `outils\videos-60fps` 11,8 Go, `outils\test-beta` 8,0 Go, `outils\intro-video` 7,9 Go, `outils\tests-divers\captures-chargement-dh` 2,8 Go (encore lu par les scripts des teasers).
- `archives-bibliotheque-20261213` 3,4 Go : seule copie des archives retirées de la bibliothèque du projet.
- `trailer\montage_final\export_final` 19 Go et `trailer\rendu_final` 76 Go : masters et images finales du trailer.
