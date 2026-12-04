# atheria-ile : code source

Mod **du serveur seulement** (les joueurs ne l'ont pas). Il dessine l'île à partir de
`config/atheria_ile/` (carte, régions, relief, plateaux, exclusions) et du datapack
`atheria_ile_datapack.zip`, pose le bord du monde et affiche les titres d'entrée des lieux.

Ce dossier est sur GitHub pour que le code ne se perde pas. Il est dans `.packwizignore` :
rien ici n'est envoyé aux joueurs.

## D'où vient ce code

Le code d'origine (0.7.4, jar du serveur daté du 25/11/2026, md5 `3ff76f1eddae…`) n'avait été
gardé nulle part. Il a été **retrouvé le 3/12/2026 en décompilant le jar du serveur**
(Vineflower 1.10.1), puis corrigé pour recompiler (83 erreurs de typage dues à la décompilation,
aucune logique changée). Les noms de variables locales (`var12`…) viennent du décompilateur.

## 0.7.5 (3/12/2026) : plus de gel au premier joueur

Avant, après chaque redémarrage, le premier joueur qui se connectait déclenchait d'un coup,
dans le tick du serveur : lecture des titres d'entrée, des plateaux de raccord, du relief
3001 x 3001 (18 Mo lus valeur par valeur) et construction de la table des biomes.
Avec le reste de l'arrivée, ça faisait « Can't keep up! … 2067ms » au 3/12.

- `Prechauffe.java` (nouveau) : tout ça est fait au démarrage du serveur (ServerStarted),
  avant que quiconque puisse se connecter, avec le temps de chaque étape dans le log
  (`[atheria_ile] prechauffage au demarrage : …`).
- `IleChamp.lireBake()` : le relief est lu en un bloc au lieu de 9 millions de `readShort()`.
- Le relief Lost Cities des 9 chunks du spawn est aussi calculé au démarrage (les mods Atheria
  le demandent à l'arrivée d'un joueur, et il passe par le bruit de l'île).
- Si le préchauffage échoue, rien ne casse : l'ancien chemin (au premier joueur) reprend la main.

Mesure sur une copie du serveur dans le cloud (mêmes mods, carte du spawn, 3/12) : préchauffage
au démarrage = titres 5 ms, plateaux + relief 29 ms, biomes 24 ms, Lost Cities 389 ms.
Le gel à l'arrivée passe de 2,4 s à 2,2 s : le mod de l'île n'en était qu'une partie, le reste est
le « démarrage à froid » de tous les mods au premier joueur (KubeJS, Easy NPC, Lost Cities…).

## 0.7.6 (4/12/2026) : accents des titres d'entrée

Bug vu au test bêta en solo : le titre d'entrée de la savane s'affichait « Savane sÃ¨che ».
Cause : `config/atheria_ile/regions.json` garde depuis le 15/11 13 textes abîmés (UTF-8 relu une fois
en Windows-1252) : « Savane sÃ¨che », « CÃ´te calcaire », « Sommet gelÃ© du BÃ©nara », « ÃŽle du volcan »…
Le code lit bien le fichier en UTF-8. Sur le serveur, les titres « personnalisés » écrits à la main
cachaient le problème ; une copie du fichier sans ces titres (le solo) l'affichait.

- `Titres.reparer()` (nouveau) : chaque titre et sous-titre est réparé juste avant d'être envoyé
  aux joueurs ; un texte déjà propre ressort tel quel. Le log le signale au démarrage
  (`[atheria_ile] titres d'entree : N titre(s) avec des accents mal encodes …`).
- Un titre personnalisé dont la clé est écrite proprement (« Savane sèche ») est aussi trouvé.
- **Le fichier `regions.json` n'est pas modifié** : son empreinte et les noms des régions servent à la
  génération du terrain (graine des palmiers, cache des exclusions). Seul l'affichage change.

Essai dans le cloud (serveur avec les fichiers de la carte du 15/11, client du pack) : 6 titres réparés
au démarrage, titre « Savane sèche » vu en jeu à l'entrée de la savane.

## Construire

```
bash construire.sh <client NeoForge 21.1.265> <serveur NeoForge 21.1.265> <jar lostcities>
```

Le script compile **tout** `src/`, puis fabrique le jar à partir du jar de référence
`base/atheria-ile-0.7.4-serveur.jar` en remplaçant seulement les classes de
`classes-modifiees.txt`. Le reste du jar reste octet pour octet celui qui tourne depuis le 25/11
(la génération du terrain ne peut donc pas changer par accident). Après une modification,
ajouter la classe touchée à `classes-modifiees.txt`. `COMPLET=1` fabrique un jar 100 % recompilé.

## Mettre sur le serveur

Seulement sur le signal de Mika : remplacer `mods/atheria-ile.jar` par le jar construit (celui posé sur le serveur est gardé dans `dist/`)
(garder le nom `atheria-ile.jar`), puis redémarrer. `dist/atheria-ile-0.7.6.jar` est prêt pour la prochaine mise à jour du serveur (pas encore posé au 4/12).
