# atheria_hud 1.1.12 (6/12/2026)

PNJ à qui l'on peut parler sur la boussole, la minicarte et la carte (Mika, 6/12 : « pour plus d'accessibilité, rendre
les PNJ avec qui on peut interagir visibles sur la world map et la minimap quand on est aux alentours, pareil sur la
boussole en haut au milieu ») :
- Le serveur joint la position des PNJ à dialogue à moins de 80 blocs au message « parler » (champ pos,
  kubejs/server_scripts/atheria_pnj_parler.js, rayon 40 -> 80 ; la bulle au-dessus de la tête reste à 40 m).
- Même icône partout, sans texte : petite bulle papier à trois points (ambre pour le PNJ de l'étape en cours).
- Boussole : bulles sur la ligne des graduations, au-dessus des lettres ; rien pour le PNJ de l'étape (le losange le
  montre) ; deux bulles qui se toucheraient n'en font qu'une.
- Carte Atheria (touche M) : bulles à la position des PNJ, jamais sur ta flèche, un allié ou une autre bulle (elles
  apparaissent en zoomant).
- Minicarte Xaero et grande carte Xaero (mondes solo) : nouvel élément de carte (PnjCarte, xaero/MinimapPnj,
  xaero/MondePnj), inscrit par réflexion seulement si les mods de Xaero sont là. Indépendant du radar (qui reste coupé).
- Coupure : config/atheria_hud/affichage.txt, « pnj_carte=non ». Serveur plus ancien (sans pos) : rien ne change.

# atheria_hud 1.1.11 (6/12/2026)

Touches toujours justes (Mika, 6/12) : un texte du serveur (astuce, bannière, aide d'action) peut écrire [[key.use]],
[[keybinds.show_wounds]]... à la place d'une touche en dur. Le HUD y met la touche réglée chez le joueur au moment où
il reçoit le texte : un joueur qui a changé sa touche lit la sienne, plus celle du pack.

# atheria_hud 1.1.10 (6/12/2026)

Guidage sans texte (bêta du 5/12, « les joueurs ne lisent pas ») :
- Repère de l'étape dans le paysage : le losange ambre de la boussole est aussi posé là où se trouve l'étape, vu à
  travers les murs, avec la distance. Dessiné seulement au milieu de l'écran (jamais sur la boussole, les barres ou les
  panneaux), effacé à moins de 8 m. Coupure : config/atheria_hud/affichage.txt, « repere=non ».
- Le PNJ de l'étape en cours porte une bulle ambre, plus grande, vue jusqu'à 64 m (les autres restent couleur papier).

# atheria_hud 1.1.9 (5/12/2026)

Retours de la bêta du 5/12 (« les testeurs sont perdus », « aucune indication de avec quel PNJ on peut dialoguer »,
« les joueurs ne lisent pas ») :
- Boussole : ruban fin en haut au centre, points cardinaux, losange ambre vers l'étape de quête avec la distance,
  chevron quand elle est derrière. Effacée pendant une barre de boss ; Jade descendu de 20 px (config/jade/jade.json).
  Coupure : config/atheria_hud/affichage.txt, « boussole=non ».
- Repère de dialogue : bulle « ••• » au-dessus des PNJ à qui l'on peut parler (message « parler » du serveur,
  kubejs/server_scripts/atheria_pnj_parler.js).

# atheria_hud 1.1.6 (4/12/2026)

## 1.1.7 (04/12/2026)
- Dialogue : la boîte semblait mettre une seconde à s'ouvrir (fil des tests). Bandes en 220 ms au lieu de 420 ms, réplique
  et nom lisibles dès l'ouverture (fondu du texte trois fois plus court).


Audit qualité (fil « Rehausser la qualité de tout le pack », choix de Mika « Tout appliquer »).
- Jade : la liste des blocs masqués (config/jade/hide-blocks.json, qui cache désormais les blocs de décor) est
  respectée en vue à l'épaule. Shoulder Surfing refaisait la visée depuis la caméra et réaffichait le nom de chaque mur
  (« Cuivre taillé exposé ciré »). Le rappel de visée d'Atheria (priorité 5000, après celui de Shoulder Surfing) rend
  « rien » pour un bloc masqué.

# atheria_hud 1.1.5 (4/12/2026)

Retours du test de Mika sur la 1.1.31 (4/12).
- Objectif de quête (« vraiment gênant à la longue, il est constamment sur l'écran et ça casse mon immersion ») : il ne
  reste plus à l'écran. Il glisse en place aux moments qui comptent puis se range : nouvelle étape (12 s, avec le trait
  de surligneur), tâche franchie (7 s), compteur qui avance (4 s), quête suivie qui change (7 s), en approchant du lieu
  (moins de 60 m, 8 s) et en y arrivant (« Tu y es », 6 s), à la connexion et au retour après une mort (10 s). À la
  demande : maintenir Tab (liste des joueurs) ou la touche « Revoir l'objectif de quête » (libre par défaut). La radio
  et les cartes d'alliance remontent en douceur quand il est rangé. La première fois qu'il se range, une petite astuce
  dit comment le revoir (une fois par PC).
- Option « Objectif : toujours » (atheria_reglages 1.0.18, config/atheria_hud/affichage.txt objectif=toujours) pour qui
  le préfère en permanence. AtheriaHud.objectifToujours() / objectifToujours(boolean).
- Écran de mort : il pouvait ne jamais s'ouvrir. Un joueur mort à la connexion restait bloqué sur « Chargement du
  terrain » (l'écran du jeu était annulé, l'ancien restait), et en partie le jeu redemandait son écran à chaque instant,
  ce qui remettait l'attente de la photo à zéro. Désormais : un écran déjà ouvert est remplacé tout de suite par le nôtre
  (sans photo), la photo n'est plus repoussée, son déclencheur passe avant les autres mods (même s'ils coupent le HUD),
  et un secours ouvre l'écran au bout de 1,5 s quoi qu'il arrive.
- Photo du polaroïd : la caméra regarde vers le bas pendant la chute et la photo est prise à 0,6 s (le corps tombe
  encore ; à 1 s le jeu le fait partir en fumée, et l'attente remise à zéro faisait souvent rater le corps). La vue à
  l'épaule (Shoulder Surfing) ou de dos n'est plus touchée : seule la première personne passe derrière le joueur le temps
  de la photo (avant, « Revenir » laissait la caméra collée au visage).

# atheria_hud 1.1.4 (3/12/2026)

Retours du test de Mika en nouveau joueur (1.1.28, 3/12) : « trop d'informations d'un coup au début », « les astuces
s'affichent en gros, trop voyant, illisible, ce design ne donne pas envie de lire ».
- Astuces et informations (genres « astuce » et « info ») : plus de ruban de chantier jaune et noir. Une petite carte
  sombre et translucide sur le côté gauche, sous la mini-carte et la note du carnet (Mika 3/12 : « sur un côté, assez
  discrète »), jamais sur le chat ; trait ambre à gauche, rubrique en petites capitales, titre en blanc, phrase
  en clair (lisible sur le ciel comme sur la neige), son discret de page tournée, un peu plus de temps pour lire.
  Le ruban jaune et noir reste pour les événements, la rubalise rouge pour les dangers.
- Connexion : rien de passager ne commence tant que le serveur n'a pas dit où en est le joueur (au plus 12 s), et les
  messages de la radio arrivés avant attendent sa réponse. Avant, la radio de la semaine, les contrats et la note du
  carnet passaient tous d'un coup, avant que le HUD sache que le joueur était débutant.
- Objectif de quête caché au réveil : il apparaît après la première discussion avec Bakoutoubo (champ « objectif »
  du message « progres », Mika 3/12).
- Première heure : l'objectif de quête s'efface à moitié pendant qu'une autre information est à l'écran, une seule
  chose attire l'œil à la fois.
- Le découpage du texte de la carte d'astuce est gardé d'une image à l'autre (pas de mesure du texte à chaque image).

# atheria_hud 1.1.3 (2/12/2026)

Découverte progressive (Mika 2/12 : « ne pas surcharger le joueur d'informations, qu'il découvre petit à petit,
surtout au début »). Nouvelle classe Rythme, pilotée par kubejs/server_scripts/atheria_progressif.js (message « progres ») :
- première heure de jeu : une seule information passagère à la fois (bannière, radio, note du carnet, bandeau du jeu),
  4 s de respiration entre deux ; la bannière passe avant la radio et le carnet ; les dangers, événements, titres
  d'entrée et l'aide de conduite ne sont jamais retenus ;
- pas de bandeau « recette débloquée » la première heure ;
- radio de l'île fermée tant que Longoni n'est pas trouvée (ou 40 min de jeu) : seuls les messages personnels
  importants passent (objet de quête, alliance) ; ensuite, la première heure, une annonce à tout le serveur au plus
  toutes les 3 minutes ;
- objectif de quête : pas de « + N autres étapes » la première heure (le livre les garde) ;
- « tout afficher tout de suite » : AtheriaHud.toutAfficher(boolean), bouton dans atheria_reglages 1.0.16,
  config/atheria_hud/affichage.txt ;
- sans message du serveur, tout s'affiche comme avant.

Boutons de l'inventaire (Mika 2/12) : une information demandée par le joueur (message « i » : /titres, /decouvertes,
/semaine, /objets_perdus et leurs boutons) passe en tête de file sans attendre son tour, et l'inventaire se ferme pour
qu'elle se voie (Rythme.montrerDemande).

# atheria_hud 1.1.2 (2/12/2026)

- Dialogues au style « cinéma » (choix de Mika), 4 réponses au plus ; bandeaux du jeu un par un ; ligne d'action
  décalée pour ne pas toucher la radio ; démonstrations jouables devant un vrai personnage.
