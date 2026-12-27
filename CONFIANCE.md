# Atheria Zombie Edition : ce que le pack fait sur ton PC

Atheria est un pack Minecraft privé (1.21.1, NeoForge) fait par Mika pour un serveur entre amis.
Cette page explique, sans jargon, tout ce que le pack installe, lit, écrit et envoie.
Tous les fichiers du pack sont publics, ici même, sur GitHub.

## Pourquoi Modrinth affiche un avertissement

Depuis 2026, l'application Modrinth avertit dès qu'un pack contient un fichier qui n'est pas hébergé sur Modrinth.
C'est une protection générale contre les arnaques, pas un verdict sur Atheria.

Le fichier d'installation d'Atheria (`.mrpack`) contient **un seul** fichier de ce genre : `mods/atheria-maj.jar`,
l'installateur du pack. Il ne peut pas être sur Modrinth car il sert à télécharger les fichiers d'Atheria
(mods maison, cartes, quêtes) qui n'y sont pas. Ce qu'il fait est décrit juste en dessous, et son empreinte
SHA-256 est listée dans [`index.toml`](index.toml) : tu peux la comparer avec celle du fichier que Modrinth te montre.

## L'installateur (atheria-maj.jar)

À chaque lancement du jeu, avant le chargement des mods :

1. il lit le fichier public [`pack.toml`](pack.toml) sur GitHub, à une version précise du dépôt (un « commit ») :
   tout ce qui suit installe exactement cette version, même si quelqu'un changeait les fichiers pendant ce temps ;
2. s'il a changé, il vérifie la **signature de Mika** ([`atheria-signature.txt`](atheria-signature.txt), voir plus bas).
   Sans signature valide, la mise à jour est refusée et le jeu démarre avec tes fichiers actuels ;
3. il ouvre la fenêtre « Atheria » (bordereau de ravitaillement), avec les nouveautés de la version ;
4. elle télécharge seulement ce qui a changé et montre les Mo reçus, la vitesse et le temps restant. Chaque fichier doit
   porter l'empreinte de la liste signée ([`index.toml`](index.toml)) : un fichier différent est jeté. Ton jeu ne change
   que quand tout est reçu et vérifié. Si la connexion coupe, elle réessaie toute seule et reprend là où elle s'était
   arrêtée, même si tu as fermé le jeu entre-temps ;
5. elle lance ensuite **packwiz-installer 0.5.14**, un outil libre ([code source](https://github.com/packwiz/packwiz-installer)),
   qui recontrôle tous les fichiers, retire ceux qui ne sont plus dans le pack et prend les quelques mods de CurseForge.
   Sa version est figée : l'outil est livré dans `atheria-maj.jar` et son empreinte est vérifiée avant chaque
   lancement. Rien d'exécutable n'est téléchargé en dehors des fichiers du pack.

6. si ton lanceur donne au jeu moins de mémoire que le pack n'en demande (5120 Mo sur un PC de 13 Go ou plus), il relance
   le jeu tout de suite avec la bonne valeur, avant le chargement des mods (quelques secondes, au lieu d'un second
   chargement complet), sans rien te demander. Une mémoire suffisante, même réglée par toi, n'est jamais touchée.
   (Avant le 6/12 il y avait une case à cocher ; `relance_memoire` vaut maintenant toujours `auto`.)
   - **Avec Prism**, la valeur est aussi gardée dans ton instance : les lignes
     `OverrideMemory` et `MaxMemAlloc` du fichier `instance.cfg` de l'instance Atheria, avec une copie d'origine
     `instance.cfg.atheria-avant`. Prism la prend en compte à son prochain démarrage : plus aucune relance ensuite.
     Le pack y ajoute aussi quelques options Java qui libèrent de la mémoire sans changer les images (`OverrideJavaArgs`,
     `JvmArgs`) : seulement celles qui manquent, jamais une des tiennes retirée ou changée, et plus jamais si tu les
     modifies toi-même.
     Si tu changes la mémoire toi-même dans Prism, le pack le voit et n'y touche plus jamais
     (`manuel=oui` dans `atheria_reglages/memoire-lanceur.properties`). Plus que la valeur conseillée, c'est accepté.
   - **Avec Modrinth App**, rien n'est écrit dans l'appli (ses réglages sont dans sa propre base de données) : la
     relance rapide reste, ou tu mets la valeur une fois dans Paramètres de l'instance > Java et mémoire. Un tuto en
     images (4 étapes) s'ouvre depuis la fenêtre « mémoire » ou en jeu : Options > Réglages auto Atheria > « Tuto mémoire ».
   - **Moins de 3 Go (3072 Mo) pour le jeu, il ne démarre pas**, même si c'est toi qui as baissé la valeur : une partie avec
     si peu de mémoire serait pleine de saccades. Le jeu se relance tout seul avec la bonne valeur ; si c'est impossible,
     une fenêtre dit quoi mettre dans ton lanceur. Un PC de moins de 6 Go de mémoire en tout ne peut pas faire tourner Atheria.

### La signature de Mika

Chaque mise à jour est signée avec une clé secrète que Mika garde **en dehors de GitHub**. L'installateur contient la
clé publique correspondante ([`signature/cle-publique.pem`](signature/cle-publique.pem)) et vérifie la signature de
`pack.toml`, qui contient lui-même l'empreinte de chaque fichier du pack. Résultat : même quelqu'un qui volerait le
compte GitHub ne pourrait pas te faire installer un pack modifié. Tu peux vérifier toi-même avec
[`signature/verifier.sh`](signature/verifier.sh).

Sans internet, le jeu démarre avec les fichiers déjà installés.
Pour couper la mise à jour : crée un fichier vide `atheria-maj.desactive` dans le dossier de l'instance.

## D'où viennent les fichiers

| Source | Quoi |
|---|---|
| Modrinth (`cdn.modrinth.com`) | la grande majorité des mods |
| CurseForge (liens officiels) | 9 mods qui n'existent que là (FTB Library, FTB Quests, FTB Teams, AllTheLeaks, Underground Bunkers, Infnexus, Walkie-Talkie Plus, Cinematic Zoom, Studious Keybinds) |
| GitHub (ce dépôt) | les réglages, scripts de quêtes, images, et les mods maison ci-dessous |

## Les mods maison

| Fichier | Ce qu'il fait |
|---|---|
| `atheria-maj.jar` | l'installateur décrit plus haut ; il attend aussi que la fenêtre de chargement soit prête avant de lancer la suite (évite un plantage rare au démarrage) |
| `atheria_reglages` | règle les graphismes selon ton PC (voir plus bas) |
| `atheria_hud` | l'interface d'Atheria : quêtes, carte, radio, écran de mort, outil `/bug` |
| `atheria-recit` | cinématiques et dialogues des personnages |
| `atheria-bestiaire` | les familles d'infectés |
| `atheria-monde` | ajustements de la carte (structures, santé) |
| `atheria-vehicules` | véhicules de l'île |
| `atheria-emf-fix` | corrige des animations (client seulement) |
| `atheria_icone` | met l'icône d'Atheria sur la fenêtre dès le début du chargement (client seulement) |
| `atheria_ambiance` | donne au jeu sans shader la même ambiance qu'avec (client seulement) |
| `atheria_parcours` | corrige des figures de ParCool, garde la vue stable quand un menu s'ouvre, retire la fenêtre de partage de données d'Essential (le partage reste coupé) et affiche « Atheria Zombie Edition » sur ton Discord (client seulement) |
| `atheria_admin` | outils de construction et de modération **réservés aux admins** (op) ; pour un joueur normal, il ne fait rien |

Aucun de ces mods n'envoie quoi que ce soit sur internet. Seul l'installateur se connecte, et seulement à GitHub
(puis aux adresses des mods listées dans le pack).

## Ce qui reste sur ton PC

- **Réglage automatique des graphismes** (`atheria_reglages`) : mesure les images par seconde et lit la quantité de
  mémoire, le nombre de cœurs du processeur et le nom de la carte graphique. Il écrit seulement dans les fichiers de
  réglages du jeu (dossier de l'instance). Rien n'est envoyé. Désactivable : `optimisation_auto=non`.
  Il prépare aussi une fois les modèles 3D des véhicules dans `atheria_reglages/modeles-3d.bin` (120 Mo), pour qu'ils
  n'occupent plus la mémoire. Tu peux effacer ce fichier jeu fermé : il est refait au lancement suivant.
- **Relance avec plus de mémoire** : uniquement si tu acceptes (fenêtre Oui / Non, ou bouton « Optimiser »).
  Pour relancer le jeu à l'identique, le mod relit la commande de lancement du jeu ; elle contient ton jeton de
  connexion Minecraft, comme pour tous les lanceurs. Elle est passée au petit programme de relance par un fichier
  du dossier de l'instance, **effacé dès qu'il est lu**, et n'est jamais envoyée. La case « carte graphique
  dédiée » (réglage Windows de ton compte, sans droits administrateur) est décochée par défaut.
- **Chat vocal** (Simple Voice Chat) : micro ouvert à la première arrivée si tu le choisis (`micro_ouvert`).
  Seuls les joueurs proches de toi, sur le serveur Atheria, t'entendent. Rien n'est enregistré.

## Ce qui part vers le serveur Atheria

Comme dans tout jeu en ligne, le serveur voit ce que tu fais en jeu. En plus :

- pour l'outil `/bug`, le serveur garde en mémoire **les 90 dernières secondes de jeu** de chaque joueur
  (position, vie, combats, messages et commandes, blocs posés). Cette mémoire s'efface en continu et n'est écrite
  que quand quelqu'un fait `/bug`, pour aider Mika à corriger le problème ;
- **captures pour /bug** (activé par défaut, tu peux le couper à l'accueil ou dans le fichier ci-dessous) : le jeu
  garde les 5 dernières images **du jeu seulement** (jamais ton bureau ni une autre fenêtre). Elles partent au serveur
  Atheria uniquement quand tu fais `/bug`. Un voyant « REC » est allumé quand c'est actif ;
- **mesures du PC pour /bug** : quand tu fais `/bug`, et seulement à ce moment, le jeu joint ses mesures pour aider à
  comprendre le problème : images par seconde des 2 dernières minutes, gels, mémoire du jeu et du PC, processeur,
  carte graphique, lanceur, réglages du jeu, ping et dernières erreurs du journal du jeu (les chemins qui
  contiendraient ton nom de compte Windows sont masqués).

**Ce que les admins peuvent voir.** Les admins du serveur (op) ont des outils de modération : regarder
l'inventaire ou le coffre de l'Ender d'un joueur connecté (pour vérifier une triche ou rendre un objet perdu), et
devenir invisibles pour surveiller une partie. **Chaque ouverture d'inventaire est notée** avec la date, l'admin et
le joueur concerné (`logs/atheria_admin.log` sur le serveur), tout comme chaque gros chantier de construction.
Un joueur qui n'est pas admin ne peut utiliser aucun de ces outils : le serveur vérifie chaque demande.

## Ce que Discord affiche

Si Discord est ouvert sur ton PC, ton profil affiche « Joue à Atheria Zombie Edition » avec le logo du pack, la version
de Minecraft et, en jeu, « Sur le serveur ». **Jamais ton pseudo Minecraft ni l'adresse du serveur.** C'est le mod
Essential qui parle à ton Discord, comme avant sous le nom « Essential Mod ».
Pour le couper : réglages d'Essential, « Set activity status on Discord », ou les paramètres d'activité de Discord.

## Ce que le pack ne fait jamais

- aucune publicité, aucune statistique, aucun traceur ;
- aucun compte à créer, aucun mot de passe demandé ;
- aucun fichier lu en dehors du dossier du jeu ;
- aucune donnée envoyée ailleurs qu'au serveur Atheria.

## Changer tes choix

L'écran d'accueil enregistre tes choix dans `config/atheria-confiance.properties` (dossier de l'instance).
Tu peux le modifier à tout moment avec le Bloc-notes ; le jeu le relit tout seul.

| Clé | Valeurs | Par défaut |
|---|---|---|
| `optimisation_auto` | `oui` / `non` | `oui` |
| `micro_ouvert` | `oui` / `non` | `oui` |
| `relance_memoire` | `auto` (toujours, depuis l'installateur 1.1.6) | `auto` |
| `captures_bug` | `oui` / `non` | `oui` (depuis l'installateur 1.1.6) |

Une question, un doute ? Demande à Mika sur le serveur ou sur Discord.
