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
(garder le nom `atheria-ile.jar`), puis redémarrer.
