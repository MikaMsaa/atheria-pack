# Essais en jeu du 13/12/2026 (copie locale 1.1.40 + correctif taxi)

Films : `outils\test-beta\A REGARDER\tests-1213\` (un dossier par essai). Son coupé pendant tous les essais : rien n'a été jugé à l'oreille.
Attaque de Longoni et première moitié du rallye : jeu + serveur d'essai séparé. Fin du rallye, chapitre 2 et chapitres : jeu seul, monde solo, même carte et mêmes scripts (mémoire).
OK = vu en jeu. KO = défaut vu. « À juger » = question de goût pour Mika.

## 1. Attaque de Longoni

| Point | Verdict | Film | Remarque |
|---|---|---|---|
| Entrée, titre, barres | OK | 01 | ~6 s de terrain pas chargé avant l'intro, titres de zone superposés vers 31-33 s |
| Vagues, gestes des gardes | OK | 02 à 06 | |
| Réfugiés à escorter | KO | 05, 07, 08 | Vague 2 : infectés collés à des réfugiés invulnérables, la vague dure jusqu'à sa limite de 7 min. Réfugiés figés si un infecté est à moins de 4,5 blocs |
| Réfugiés sauvés | OK | 09, 10 | Pas comptés si on s'arrête juste devant la porte |
| Obusier (boss) | **KO majeur** | 11, 12 | Le serveur gèle 7 à 15 s, plusieurs fois (186 s cumulées). Le mod Spore demande « ai-je le droit de casser ? » des milliers de fois, et chaque demande passe par atheria_protection.js et Open Parties and Claims. Un cache côté script ne suffit pas : à traiter en Java (atheria-correctifs) |
| Victoire, classement, récompense, carte remise | OK | 12, 13, 14 | 46 blocs remis |
| Défaite « La porte a cédé » | OK | 15 | |
| Cratère devant la porte | **KO, cause non confirmée** | 15, vers 61 s | Trou d'environ 11 blocs, joueur enterré, écran noir à la remise (1 255 blocs). Pas revu au film 16 (34 blocs). Piste : la bombe de chair de Spore, qui n'est pas une explosion normale et échappe au filtre |
| `/live stop` | OK | 16 | Carte remise, plus aucune entité, joueur ramené |
| Reconnexion pendant l'attaque | OK | - | |
| À deux joueurs | Non fait | - | Mémoire |

Petits défauts : « Le jour se lève » annoncé en pleine nuit ; pistolet prêté pas en main si la barre est pleine ; barre de la porte en biseau de près ; deux paires d'habitants l'un dans l'autre (2470 -2965 et 2493 -2964). À juger : nuit presque noire avec le shader, voile vert de Spore.

## 2. Rallye de la RN1

| Point | Verdict | Film | Remarque |
|---|---|---|---|
| Paddock, portique, barrières, 12 spectateurs, voitures | OK | 20 | |
| Film de grille | OK | 20 (20-34 s), 24 (9-24 s) | |
| Cinq feux rouges puis vert | OK | 24 (25-35 s) | |
| Barre du haut, chrono, position | OK | 22 à 26 | |
| **La voiture du joueur n'est pas là où le serveur la croit** | **KO majeur** | mesuré | Après chaque mise en place (grille, remise sur la route) : 25 blocs d'écart à l'écran, voiture dans un bâtiment. Cause : `rmtsPlacer` ne prévient pas le jeu des joueurs. Correctif prêt et essayé : `corrections-proposees\atheria_rallye_mts.js`. Avec lui, écran et serveur concordent (grille, 4 déplacements, course) |
| Conduite | OK | 22, 22b, 23 | Pilote automatique : 7 km d'affilée, de la grille au point 6 600 sur 7 932, sans blocage. Les derniers km avant Coconi n'ont pas été roulés (avance directe à la porte 4) |
| Public aux 4 portes | OK | 24 (45 s), 25 (6 s péage, 20 s camp), 26 (début) | 6, 6, 6 et 8 spectateurs. Huées des Coupeurs au péage : pas vérifiées, son coupé |
| Bonus (Nitro, Blindage) | OK | 22 | |
| Arrivée, film du podium, récompense, retour | OK | 26 (10-45 s) | |
| Voiture immobile 60 s retirée | OK | - | |
| Joueur déconnecté en course | OK | - | Rallye annulé proprement |

Petits défauts : annonces en retard (« PARTEZ ! » environ 6 s après le vert ; encore plus tard quand j'ai avancé le départ, film 25 début) ; radio du rallye titrée « CETTE SEMAINE » ; cadre « Berline rouge, 2 bidons à siphonner » affiché en conduisant ; le podium garde le temps de mes raccourcis, 2 min 04 n'est donc pas un vrai temps.

## 3. Chapitre 2

| Point | Verdict | Film | Remarque |
|---|---|---|---|
| Pièces données par la quête | OK | 30 | moteur, roue, bidon |
| Monter la pièce accroupi, verser le bidon | OK | 30 | Roue, moteur, puis réservoir 3 000 / 6 000. Au premier accroupissement la case active avait changé, la pièce n'est pas montée : pas revu au second essai |
| Conduire du col au carrefour de Coconi | OK | 31 | 2 549 blocs en 5 min 05 à environ 9 blocs/s, sans blocage ; essence 2 664 à environ 870 : un bidon suffit. Arrêt au carrefour, à ~140 blocs du Refuge. Ma première tentative a fini dans un arbre : erreur de mon tracé |
| Cadre du taxi | KO mineur | 30, 31 | Affiche « Réservoir vide » alors qu'il reste de l'essence |
| Kamel blessé | À juger | 32 | Assis puis main au visage (13 s et après), mais debout et droit la moitié du temps, et pendant le dialogue. Pas de tremblement visible |
| Barrage du péage | OK | 33 (5-15 s) | Bandeau, 3 Coupeurs en ~6 s. Vinicius abattu : « Le barrage est tombé » (60 s) |
| Bacar B. à travers la guérite | OK | 34 (5 s) | Clic sur le comptoir, le dialogue s'ouvre |
| Kamel à travers les barreaux | OK | 34 (55 s) | Sans clé il le dit, avec la clé « Ouvrir la cellule ». Trop loin (5 blocs) rien ne se passe, normal |

## 4. Chapitres à la semaine

Essayé avec un calendrier d'essai qui croit que le serveur a ouvert il y a une heure.

| Point | Verdict | Film | Remarque |
|---|---|---|---|
| `/chapitres etat` | OK | image carnet | Dates justes : 2, 9, 16, 23 et 30 janvier, 21 h |
| Chapitre 2 en gris avec sa date | OK | 40, image | |
| **Chapitres 3, 4, 5 et Final en gris** | **KO** | 40, image | Absents du carnet, même après `/chapitres ouvrir 3`. Cause : les deux premières étapes du chapitre 2 (5EE4AF7A9B368826, 141EFC1DB5DCC20B) ont « hide_until_deps_complete », ce qui cache toutes les suivantes, donc les chapitres entiers. Piste : retirer ce réglage sur ces deux étapes (ch2.snbt), les verrouiller suffit |
| `/chapitres ouvrir 2` | OK | 41 | Bandeau « Chapitre 2 ouvert », carnet passé en couleur |
| `/chapitres ouvrir 3` | Bandeau OK, carnet KO | 41 (12 s) | Voir ci-dessus |
| À deux joueurs | Non fait | - | Mémoire |

## Non fait

- Tout ce qui demande deux joueurs : mémoire.
- Sons (huées, klaxon, radio) : son coupé.
- Derniers 1 300 points du rallye roulés en vrai.

## Journal

185 scripts sur 185, 0 erreur KubeJS au démarrage. Erreurs habituelles et sans effet vu : recettes et butins de mods absents (railways, thirst, jurassicreborn), « roller2 » de MTS.

## Mémoire

PC : 14 188 Mo. Relevé du 13/12 à 06:30:59 (jeu + serveur d'essai relancés, 7 min après l'arrêt ; détail dans `memoire-releve.txt`) : 220 Mo libres.
Aucun relevé par programme n'a été pris à la seconde de l'arrêt (06:23:20) : c'est le plus proche.

| Programme | Mo |
|---|---|
| Jeu | 5 336 |
| Serveur d'essai | 2 300 |
| Claude (11) | 1 137 |
| Mémoire compressée | 837 |
| PowerShell (5) | 266 |
| Services Windows | 256 |
| Antivirus Windows | 155 |
| Discord | 127 |
| Notion | 113 |
| Affichage Windows | 112 |

Le serveur d'essai est tombé sur sa propre limite, que j'avais mise à 3 Go (`OutOfMemoryError`, pendant une sauvegarde, après 7 km conduits). Journal du pilote, mémoire libre la plus basse : 5 Mo, 16 Mo et 20 Mo selon la passe, jeu jusqu'à 6 536 Mo.
Jeu seul (fin des essais) : 7 173 Mo libres au départ, 229 Mo au plus bas, jeu jusqu'à 6 607 Mo. La marge demandée (pic + 500 Mo) n'était donc tenue que de justesse au départ, pas pendant le chargement ; ensuite 500 à 1 300 Mo libres.

## Place disque

Environ 2,9 Go : 2 092 Mo de films et journaux (`tests-pc-1213\passes`, les films de A REGARDER sont les mêmes fichiers, pas des copies), 696 Mo de carte ajoutée à `srv-copie-0612\world`, 58 Mo dans `solo-retires`. Reste 137 Go.

## Remise en ordre

Jeu et serveur fermés, verrou rendu, instance remise. Copie `srv-copie-0612` : robot retiré et script du rallye d'origine remis (tout est dans `_ancien\20261213-avant-1140`). Son monde garde la trace des essais (Vinicius tué, chapitre 3 ouvert) : noté dans son ETAT.txt.
