# Test PC : musique Pusher de l'attaque de Longoni (23/12)

Copie **Atheria-Test-Sons**, monde solo superplat, joueur à Longoni (2470 67 -3010), réglages son de la copie
(général 0,34, musique 0,20). Pas de serveur local, fenêtre du jeu traversable à la souris, jeu fermé par son PID.

**À écouter : `test-pusher-2312.mp3`** (160 kb/s, 11 min 24 s). La commande `/atheria_musique siege_debut` tombe
à **3:05,8** dans le fichier. Il faut ajouter 3:05,8 à tous les temps « t » ci-dessous.
Le son du PC entier est enregistré : on entend aussi les ambiances d'Atheria (environ −51 dB entre les morceaux).

## Résultat

| Contrôle | Résultat |
|---|---|
| Téléchargement des 5 musiques depuis le Drive | OK, les 5 sha256 correspondent |
| Fichiers posés (archive md5 0cf4d0be…, puis correctif Spore md5 75a271ec…) | OK |
| Erreurs KubeJS (startup 9/9, client 28/28, serveur 211/211) | 0 erreur, 0 avertissement |
| Lignes « attaque de Longoni » dans l'ordre | OK : Pusher en morceaux, debut, repit, victoire, action, defaite |
| Un seul flux musical à la fois | OK : jamais 2 pistes Pusher en même temps (relevé chaque seconde) |
| Musique de fond pendant l'attaque | OK : elle s'arrête au lancement et ne revient pas jusqu'à la fin du test |
| Musique de Spore par-dessus Pusher | **KO au 1er passage** (they_awaken, 3 s), **OK au 2e** avec le correctif : `spore:manmade_horrors` refusée à t=388 s |
| Répit : arrêt net de l'action puis calme | OK : coups jusqu'à t≈134,7 s puis calme (−52 dB) |
| Chute de la montée vers t≈244 s | OK : t=243,4 s, soit 113,4 s après `/siege_repit` (attendu 114 s, écart inférieur à un temps de 0,53 s, dû au calage du répit sur la mesure) |
| Victoire = fin du morceau | OK : la fin du morceau, jouée jusqu'au bout, puis plus rien que l'ambiance jusqu'à la vague suivante |
| Trou ou doublé audible aux raccords | Aucun (voir le détail) |

## Instants (t = secondes après `/siege_debut`)

| Commande | t commande | Départ entendu | Écart |
|---|---|---|---|
| siege_debut | 0,00 | 0,12 | +0,12 s (début du fichier) |
| siege_repit | 129,99 | 133,96 | +3,97 s : voulu, calé sur la mesure pour que la chute tombe sur la corne |
| siege_vagues (en plein répit) | 249,99 | aucun changement | voulu : le répit continue, sa montée et sa chute deviennent l'action |
| siege_victoire | 324,99 | 326,02 | +1,03 s : attente du 1er temps de la mesure suivante |
| siege_vagues (après victoire) | 349,99 | ≈350,0 | tout de suite |
| siege_defaite | 389,99 | 390,77 | +0,78 s : calé sur le temps |

## Raccords (enveloppe par 50 ms, ±1 s, et alignement sur les fichiers d'origine)

- **debut → repit (134,0 s)** : le niveau reste celui de la musique jusqu'aux derniers coups, puis le calme. Aucun creux
  sous l'ambiance et aucun pic : pas de trou, pas de doublé.
- **repit → victoire (326,0 s)** : enveloppe continue de −37 à −44 dB, sans creux ni bosse. L'analyse spectrale montre
  l'ancien morceau à 4 % dès 0 ms et le nouveau à 43-97 % : coupe franche, sans recouvrement.
- **victoire → action (350,0 s)** : la victoire était déjà finie (vers 340 s). L'action part tout de suite sur l'ambiance.
  C'est le comportement voulu, pas un trou.
- **action → defaite (390,8 s)** : l'action continue jusqu'au raccord, puis les deux coups de l'arrêt net et le calme.
  Pas de creux ni de doublé.
- Le code coupe l'ancien morceau et lance le nouveau dans le même tick (`atheriaSiegeJouer`), donc un doublé n'est pas
  possible. Le relevé du jeu confirme qu'il n'y a jamais 2 pistes d'attaque actives.

## Ce qui reste à savoir

- La musique « fantôme » `atheria_accueil:chargement_musique` reste comptée comme active à un volume négatif tout le
  test (défaut connu du 23/12, inaudible). Le relevé l'affiche donc comme « 2 musiques ».
- Le monstre Spore invoqué près du joueur n'est pas apparu (0 entité, sans doute refusé à Longoni). C'est quand même une
  musique Spore qui a démarré d'elle-même et qui a été refusée, donc le correctif est vérifié sur un vrai cas.
- La corne et les vagues du vrai siège n'ont pas été jouées : seules les commandes `/atheria_musique` l'ont été.
  Le calage sur la corne n'est donc vérifié que par le calcul (114 s).
- Testé en solo uniquement, pas sur serveur.
- Le 1er passage (15 h 39) n'a pas d'enregistrement : mon enregistreur ne s'ouvrait pas sur la sortie SteelSeries Sonar
  8 canaux. Il est corrigé dans `outils\sons\test-sons\enregistrer-son-2312b.py`.

## Fichiers

- `test-pusher-2312.mp3` (13,7 Mo), `son.wav` (WAV stéréo 96 kHz, 263 Mo, gardé pour réécouter).
- Journaux et analyses : `outils\sons\inventaire\test-pusher-2312\` (client.log, latest.log, analyse*.txt/json ;
  `passage1\` = 1er passage).
- Outils : `outils\sons\test-sons\*pusher-2312*`, `analyser-pusher-2312*.py`, `enregistrer-son-2312b.py`.
- Place écrite sur le disque : environ 375 Mo (263 Mo de WAV, 84 Mo de mondes et journaux du jeu pour les 2 passages,
  25 Mo de musiques, 14 Mo de mp3, 3 Mo de journaux).
- Copie remise comme avant le test : les deux fichiers sont recopiés depuis `minecraft\avant-pusher-2312\`
  (md5 vérifiés), le scénario de test précédent est remis. Le dossier `musique\siege` reste en place.
