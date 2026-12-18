# Tests PC en attente du fil « Faire avancer le modpack vers la sortie » (13/12/2026)

Demande de Mika (13/12 00:57 UTC) : « Le trailer est libéré fais tout les tests qui étaient en attente du pc ».
Tu es une session Claude Code sur le PC de Mika. Tu fais les essais, tu filmes en 60 images par seconde, tu rends un tableau de résultats.

## Règles (toutes de Mika, sans exception)
- Tout passe par la file `outils\file-pc\` (LISEZ-MOI.md, `deposer.ps1`, verrou `outils\pause-file.lock`). Un seul jeu à la fois. D'autres fils (« Changer l'adresse du serveur », « Détecter les crashs ») déposent aussi des travaux : ne jamais annuler ni doubler les leurs.
- Outil existant à réutiliser : `outils\test-beta\pilote.ps1` (mode partie, robot `zz_beta_client.js`, phases, films ffmpeg 60 i/s, fenêtre traversable à la souris, jamais de focus pris, tout remis en place à la fin). Lis-le avant d'écrire quoi que ce soit. Ajoute tes phases au robot dans des copies datées, ne casse pas les phases des autres.
- Le jeu de test : fenêtré, traversable à la souris, ne prend jamais clavier, souris ni focus. Jamais de jeu laissé ouvert : délai global, fermeture en `finally`, seulement les PID que tu as lancés.
- Ne rien supprimer (déplacer dans un dossier daté). Ne jamais toucher `serveur\server.properties` ni le monde « ZZ Villes 33 ». Ne jamais changer les mods du profil de test pendant qu'un essai peut démarrer.
- Rien sur le vrai serveur Minestrator, rien sur GitHub (aucun push, aucun commentaire).
- Si tu écris plus de 1 Go sur le PC : note quoi, où, combien, pour le dire à Mika.
- Ne demande rien à Mika pour les étapes courantes. Un vrai blocage : rends la main avec ce que tu as.

## Le serveur d'essai
Copie locale `outils\test-beta\srv-copie-0612` (127.0.0.1:25590, voir comment `pilote.ps1 -Serveur` s'en sert et les anciens `job-qc*.json`). Elle date du 6/12 (1.1.38). La mettre en 1.1.40 comme le vrai serveur :
- paquet déjà sur le PC : `outils\minestrator\maj-1.1.40\maj-1.1.40.zip` (+ LISTE.txt : anciens jars à mettre de côté, jamais supprimés) ; l'extraire à la racine de la copie, serveur arrêté ;
- puis poser par-dessus le correctif du taxi de Kamel (pas encore publié) : `outils\test-beta\tests-pc-1213\branche-taxi\` (1 script serveur, ch2.snbt, 2 fichiers de langue des quêtes ; le client reçoit `kubejs\client_scripts\atheria_infobulles.js` par -FichierTest) ;
- démarrage attendu : tous les scripts KubeJS chargés avec 0 erreur, 226 quêtes. L'instance Prism `Atheria` se met à jour seule depuis GitHub main (1.1.40-beta).
- Le serveur réel a simulation 6, vue 8 : garder pareil. `difficulty hard`.

## Les essais, par ordre de priorité
Pour chacun : un film 60 i/s par moment clé (30 à 90 s, pas le déroulé entier), 2 ou 3 images, et le verdict OK / KO / à juger par Mika. Noter toute erreur `[KubeJS` du journal serveur et client.

### 1. L'attaque du district de Longoni (événement d'ouverture)
Commandes opérateur : `/siege lancer`, `/siege etat`, `/siege vague <1-6>`, `/siege porte <n>`, `/siege fin`, `/live stop`. Films seuls : `execute as <joueur> run siege_cine intro|vague <n>|victoire|defaite` (pendant l'attaque). Joueurs : `/siege_retour`.
Porte du district vers 2487 66 -2958, champ x 2360..2640 z -2975..-2770. 6 vagues, pause de 2 min entre vagues (réparation de la porte par les joueurs à moins de 9 blocs), boss « l'Obusier » en vague 6. Perdable à partir de la vague 4.
À filmer et vérifier :
- film d'introduction et titre « choc » (lisible, pas de saut de caméra, pas d'image noire) ;
- barre de vie posée sur la porte (avec le shader allumé puis éteint) et barres de boss sous la boussole, à l'échelle d'interface de Mika, sans chevauchement avec l'infobulle Jade ;
- gestes des PNJ en mouvement : gardes PAF (alerte, combat, touché, repos, victoire), Sergent Ali au mégaphone, réfugiés qui arrivent à la porte, habitants qui vont aux abris puis acclament ;
- une vague normale, le film d'une nouvelle vague, le boss et son escorte, la victoire (`/siege fin`) avec podium et classement ;
- la défaite : porte à 0 à partir de la vague 4, titre de défaite ;
- `/siege_retour`, un joueur qui arrive en retard (déconnexion puis reconnexion pendant l'attaque) ;
- à deux joueurs si tu as un moyen simple (second compte ou faux joueur), sinon le dire.
- après `/live stop` ou la fin : journal « carte remise en état », plus aucune barre ni entité d'affichage.

### 2. Le rallye de la RN1
`/live rallye start 1`, puis `/rallye` (téléporte au paddock), s'asseoir (`/rallye essai asseoir`), `/rallye depart`, `/rallye essai aller <n°> <point|p1..p4>` pour avancer sans conduire, `/rallye essai fin`, `/rallye etat`.
À filmer : le portique de départ et ses 5 feux, le film de grille (titre « LE RALLYE DE LA RN1 », vu par un joueur assis : pas de caméra « dans la tête », pas d'image noire), les barres du haut de l'écran, le public à chaque porte (Longoni, Station Total, péage de Bacar où les Coupeurs huent, camp RN1, Coconi), l'arrivée, le film du podium. Une vraie portion conduite si le robot sait tenir Z (une voiture immobile 60 s est retirée).

### 3. Chapitre 2
- Taxi de Kamel (correctif posé) : au col (-932.7 125.4 1247.8). Joueur avec les tags `q_ch1_checkpoint` et `q_ch2_morsure` : `/ftbquests change_progress <joueur> complete 7D1746460F94FFA8` doit donner moteur, roue et bidon. Pièce en main, s'accroupir à moins de 5 blocs du taxi : la pièce se monte (moteur puis roue). Clic droit au sol avec le bidon à moins de 6 blocs : plein. `/atheria_taxi etat` (op) dit ce qui manque. Puis monter et ROULER jusqu'au Refuge de Coconi (2,1 km au nord, repère de la boussole) : temps, essence restante, endroits où la route bloque. Si le robot ne sait pas conduire tout le trajet, filme au moins la réparation, le démarrage et 300 m de route.
- Kamel blessé au col : ses gestes (assis, main sur la plaie, tremblements).
- L'attaque du barrage du péage : arrivée des trois Coupeurs au premier coup sur Vinicius.
- Le clic droit à travers la vitre de Bacar B. et les barreaux de la cellule de Kamel.
Attention : le col est en air toxique. Masque `tacz_tactical_breaching:gas_mask` + `atheria:filtre`, ou joueur en créatif pour filmer.

### 4. Chapitres à la semaine
Carnet de quêtes le jour de la sortie (chapitres 2 au final en gris avec leur date), `/chapitres etat`, `/chapitres ouvrir 2` : bandeau, carnet après. À deux joueurs si possible.

## Ce que tu rends
- Films et images dans `outils\test-beta\A REGARDER\tests-1213\`, un sous-dossier par essai, noms clairs en français.
- `outils\test-beta\tests-pc-1213\RESULTATS.md` : un tableau par essai (point, verdict, film, remarque), les erreurs de journal, ce qui n'a pas pu être fait et pourquoi, la place écrite sur le disque.
- Un compte rendu court dans ta réponse finale : chemins, verdicts, défauts trouvés (avec l'heure dans le film), rien d'enjolivé.
- Laisse le PC propre : aucun jeu ni serveur d'essai ouvert, verrou rendu, instance remise comme avant.
