// Atheria - fil rouge (bêta du 6/12, Mika : « pas de fil conducteur après l'étape du chien, qu'est-ce qu'il faut faire,
// où aller... Il faut vraiment guider le joueur » ; « voir Longoni en détails d'abord, puis on passe à la suite »).
// L'objectif de quête du HUD (flèche de la boussole, colonne de lumière, objectif qui glisse à l'écran) existe déjà ; il
// manquait la relance quand le joueur traîne, et des PNJ qui appellent. Ici, pour l'étape de l'histoire en cours (groupe
// « Campagne » de FTB Quests, avancée de l'alliance comprise) :
//  - RAPPEL : rien n'a avancé dans l'histoire depuis 5 minutes de jeu → un son discret et une ligne « Objectif : … à
//    230 m » au-dessus de la barre d'objets ; puis toutes les 7 minutes, 6 fois au plus pour une même étape ;
//  - APPEL : à moins de 32 blocs du PNJ que l'étape demande d'aller voir, il fait signe et lance une phrase (une fois par
//    minute tant que le joueur n'est pas venu à 5 blocs de lui) ;
//  - ZOOM DE REPÉRAGE (Mika 6/12 : « exploiter le Cinematic Zoom comme pour le chien pour mettre en avant ce qu'il y a à
//    faire ou l'endroit intéressant ») : à chaque nouvelle étape dont le lieu est entre 12 et 110 blocs, une fois, la
//    caméra quitte l'épaule du joueur, glisse jusqu'au PNJ ou au lieu, s'y arrête une seconde, puis rend la main (4 s,
//    passable avec Espace, joueur invulnérable). Rejoué une fois au premier rappel si le joueur est toujours perdu.
//    Pas de trajet libre (murs, toits) même par au-dessus : pas de zoom, la flèche suffit ;
//  - jamais pendant une cinématique, l'arrivée protégée ou la vidéo, ni après 6 heures de jeu dans le chapitre en cours
//    (le joueur connaît les lieux ; compté depuis la première connexion pour le prologue et le chapitre 1).
var FIL = {
  periode: 400,          // contrôle toutes les 20 s
  premierSec: 300,
  ensuiteSec: 420,
  maxRappels: 6,
  appelRayon: 32,
  appelSec: 60,
  maxJeuTicks: 6 * 3600 * 20,
  groupe: '655C988475622574',
  // quête « Le checkpoint » : le contrôle de Rayek est personnel (Mika 2/12), voir atheriaFilEtape ('' = sans effet)
  controle: '1B0324F1DEFCFC25',
  // étapes de l'histoire que l'on sait situer : lieu, PNJ (tag dialogue.*), sa phrase d'appel, et la consigne du zoom
  // (une ligne au centre bas de l'écran, même police et même bandeau que « Un chien t'attend devant la porte. Suis-le. »)
  etapes: {
    '1B0324F1DEFCFC25': [2480, -2954, 'Brigadier Rayek, porte du district', 'dialogue.brigadier_rayek', 'Toi, là ! Le contrôle, c\'est ici. Approche.', 'Le Brigadier Rayek t\'attend au contrôle de la porte du district.'],
    '0B4512FBF20C6FD8': [2360, -3012, 'Docteure Saouda, infirmerie', 'dialogue.docteure_saouda', 'C\'est toi, le nouveau ? Viens, que je t\'examine.', 'La Docteure Saouda doit t\'examiner à l\'infirmerie.'],
    '731C1C8D4812CD82': [2367, -3087, 'Mzé Chébani, les Ateliers', 'dialogue.chef_atelier', 'Karibou ! Viens voir les Ateliers, c\'est ouvert à tout le monde.', 'Mzé Chébani t\'ouvre les Ateliers. Va le voir.'],
    '5C69C7C8BACB3868': [2526, -3114, 'Eniy, camp des conteneurs', 'dialogue.eniy', 'Hé, client ! Approche, j\'ai des affaires pour toi.', 'Eniy fait ses affaires au camp des conteneurs. Va le voir.'],
    // 7/12 : le tableau est à 21 blocs du stand d'Eniy (pas « à côté ») : le plan montre le tableau seul, de face
    '3DC562D7135D9519': [2504, -3118, 'Tableau d\'échange, marché gris', null, null, 'Le tableau d\'échange du marché gris, sous l\'auvent du conteneur orange : on y troque entre survivants.', 65.6],
    '157159353B183695': [2543, -3064, 'Panneau des exécutions, quai', null, null, 'Va lire le panneau des exécutions, sur le quai.', 67.5],
    '48311CE445AC1AFC': [2530, -2020, 'Majicavo, maisons de la patrouille', null, null, 'La patrouille n\'est pas rentrée de Majicavo.', 67.6],
    '452E341A6D89534B': [2158, -2762, 'Kamel, entrée des galeries', 'dialogue.kamel_galeries', 'Psst. Par ici. Pas trop fort.', 'Kamel t\'attend à l\'entrée des galeries. Discrètement.'],
    // la caisse d'abord (entrepôt de la PAF, au port), puis Kamel la reçoit en main propre (atheria_remises_pnj.js)
    '14946FF15EA452ED': [2465, -3069, 'Entrepôt de la PAF, port', null, null, 'La caisse de médicaments est dans l\'entrepôt de la PAF. Entre par le grand portail, côté quais. Ensuite, porte-la à Kamel.', 66.6],
    '39FBED3BC64098C7': [2360, -3054, 'Brigadière Kayssi, QG de Longoni', 'dialogue.brigadiere_kayssi', 'Toi. Entre, j\'ai à te parler.', 'La Brigadière Kayssi veut te voir au QG.'],
    // audit des chapitres 1 et 2 (Mika 6/12 : « après Rayek on voit Eniy et c'est tout ») : toutes les étapes situées
    // Revue du chapitre 1 (11/12) : ces deux étapes n'avaient pas de PNJ. Le repère de la corvée tombait au-dessus de
    // l'eau du port, au pied du mur est (rien à y faire, les matériaux partaient tout seuls de l'inventaire), et celui
    // du dossier envoyait à Majicavo, à 1 km, alors que les papiers tombent dans n'importe quelle caisse. Maintenant :
    // Mzé Chébani explique la corvée, prête une pioche et reçoit les matériaux ; Rayek reçoit les papiers.
    '2ED5CAB404CB326D': [2480, -2954, 'Brigadier Rayek, porte du district', 'dialogue.brigadier_rayek', null, 'Dossier CAF : fouille les caisses des maisons vides, puis rapporte les papiers au Brigadier Rayek.'],
    '06C4167A8B705FE2': [2367, -3087, 'Mzé Chébani, les Ateliers', 'dialogue.chef_atelier', 'Hé, le nouveau ! Y a une corvée à ton nom. Viens voir.', 'Mzé Chébani a une corvée pour toi, aux Ateliers.'],
    '268A32CB5BC72FD1': [2375, -3058, 'Bureau de Pax, QG de Longoni', null, null, '3 archives : le registre au bureau de Pax, une lettre dans les galeries, une copie chez Eniy.', 68.6],
    '75904C602107C24C': [2360, -3054, 'Brigadière Kayssi, QG de Longoni', 'dialogue.brigadiere_kayssi', null, 'Si tu choisis la PAF, la clé des galeries va à Kayssi.'],
    '241F0E35768EBFE6': [2158, -2762, 'Kamel, entrée des galeries', 'dialogue.kamel_galeries', null, 'Si tu choisis les Passeurs, va prévenir Kamel aux galeries.'],
    // le mur est borde le bassin du port : il se rejoint par le haut des remparts (FIL.suites, plus bas), pas par le quai
    '442B76F23894199F': [2625, -3055, 'Mur est de Longoni', null, null, 'La sirène sonne : tiens sur le mur est de Longoni au moins la moitié de l\'alerte.', 71],
    '1A91DBAE0D5C0377': [2625, -3055, 'Mur est de Longoni', null, null, 'Tiens 5 minutes de nuit sur le mur est de Longoni, puis repousse 15 infectés.', 71],
    '5EE4AF7A9B368826': [2363, -3060, 'Kamel, cellule du QG', 'dialogue.kamel_cellule', 'Hé. Par ici. Sors-moi de là.', 'Kamel est en cellule au QG de Pax. Il te faut une clé.'],
    '141EFC1DB5DCC20B': [1896, 82, 'Kamel, sous le pont de Dembeni', 'dialogue.kamel_pont', 'T\'es venu. Descends, on parle.', 'Kamel se cache sous le pont de la RN1, à Dembeni.'],
    '7C42030B69105FC6': [2770, -575, 'Station Total de la RN1', null, null, '2 bidons d\'essence : la station Total de la RN1 en garde toujours.'],
    // revue du chapitre 2 (12/12) : étapes qui n'avaient aucun lieu. Le bouchon = la centaine de voitures arrêtées devant
    // la station (la photo sort du premier coffre fouillé là, atheria_quetes_pitie.js) ; les trois voies du péage.
    '4B23934C2C40F8A5': [2786, -602, 'Bouchon de la RN1, devant la station Total', null, null, 'La photo est restée dans le bouchon, devant la station Total. Fouille un coffre autour des voitures.', 67.6],
    '5A1F31911D79EF4B': [1617, -41, 'Péage de Bacar B.', 'dialogue.bacar_b', 'Halte. Ici, on paie ou on fait demi-tour.', 'Le péage de Bacar B. bloque la RN1.'],
    // les trois voies du péage s'ouvrent ensemble : la même consigne, sans pousser vers l'une d'elles (dite une fois, voir ditAuDebut)
    '67F798064B271A21': [1617, -41, 'Péage de Bacar B.', 'dialogue.bacar_b', null, 'Un seul choix pour passer le péage : payer 24 munitions à Bacar B., abattre Vinicius devant la barrière, ou contourner par la forêt.'],
    '1FA2D01AB6A2EDA6': [1617, -41, 'Péage de Bacar B.', 'dialogue.bacar_b', null, 'Un seul choix pour passer le péage : payer 24 munitions à Bacar B., abattre Vinicius devant la barrière, ou contourner par la forêt.'],
    '66F4C56ED102C5EF': [1617, -41, 'Péage de Bacar B.', 'dialogue.bacar_b', null, 'Un seul choix pour passer le péage : payer 24 munitions à Bacar B., abattre Vinicius devant la barrière, ou contourner par la forêt.'],
    '3E45848D24FB189D': [1047, -65, 'Kamel, feu de camp des ruines', 'dialogue.kamel_feu', 'Viens t\'asseoir. Le feu tient encore.', 'Kamel a allumé un feu dans les ruines. Rejoins-le.'],
    '6F26794CE1DF2F33': [-1049, 1206, 'Station radio, route du Bénara', null, null, 'La station radio de la route du Bénara. Rayade y est passé : fouille la salle de l\'émetteur.', 116.6],
    '64B1FD805D59CE63': [-1049, 1206, 'Tombe de Rayade, station radio', null, null, 'Marque la tombe de Rayade d\'un panneau, à la station radio.', 116.6],
    '7D1746460F94FFA8': [-941, 1248, 'Kamel, col après la station radio', 'dialogue.kamel_morsure', null, 'Kamel est tombé au col, sur la route, près du taxi jaune. Va le voir.'],
    '6D2175E423E205B2': [-941, 1248, 'Kamel, col après la station radio', 'dialogue.kamel_morsure', null, 'Un antifongique pour Kamel. Ça lui laisse un peu de temps.'],
    '2909F01C0F07507F': [-1026, -830, 'Zaida, le Refuge de Coconi', 'dialogue.zaida', 'Toi, t\'es pas d\'ici. Entre, vite.', 'Zaida tient le Refuge de Coconi, derrière le barrage.'],
    '5A8B4FD3F0FF2C27': [-950, -990, 'Iwania, Coconi', 'dialogue.iwania', null, 'Iwania, à Coconi. La photo du taxi est pour elle.'],
    '0721B568A986E09C': [-808, -932, 'Angellow, Coconi', 'dialogue.angellow', null, 'Angellow traîne au petit camp à l\'est de Coconi.'],
    '787E9EDF134DE7C1': [-1010, -860, 'Le Refuge de Coconi', 'dialogue.zaida', null, 'Le Refuge se prépare à la lune de sang : Zaida attend des rondins de chêne, du fer et de la poudre.'],
    '28153527678D4A6C': [-1010, -860, 'Le Refuge de Coconi', null, null, 'Tiens une nuit au Refuge de Coconi, puis repousse les infectés.', 73.6],
    // essai du chapitre 3 (20/12) : le chapitre n'avait aucune étape ici. Le rappel et la piste renvoyaient donc à la
    // dernière étape connue encore ouverte, « Un peu de temps », au col de Kamel, à l'opposé de Routouba.
    // La mine et le bunker pointent leur entrée (relevée sur la carte gelée), pas le coffre au fond.
    '6F78FABA9ECBE203': [-904, -1035, 'Routouba, devant le barrage de Coconi', 'dialogue.routouba', 'Toi... approche. J\'ai besoin d\'aide.', 'Routouba est blessé devant le barrage de Coconi. Il lui faut une attelle, une trousse de soins et un antifongique.'],
    '51424CD0921ECEA0': [-2040, 1320, 'Tour du relais', null, null, 'Monte tout en haut de la tour du relais et installe le boîtier d\'écoute.'],
    '1BED2FF43B0A15BB': [-1042, 2914, 'La carrière, entrée de la mine', null, null, 'Le fusible Somaco est au fond de la mine de la carrière. Garde un masque et 2 filtres.'],
    '71C022316E8788CC': [-3704, 1065, 'Bunker du relais', null, null, 'Le journal de l\'opérateur est dans le bunker du relais. Mieux vaut y aller à plusieurs.'],
    '493426E2E8FDAC97': [-1805, -5096, 'Labo 7', null, null, 'Le terminal du labo 7 est au sous-sol. Il attend un code à 4 chiffres : la radio te l\'a donné.'],
    '7C08E676813C9413': [-2118, -96, 'Skipoutchou, camp des Goblini', 'dialogue.skipoutchou', 'Par ici. On t\'attendait.', 'Skipoutchou tient le camp caché des Goblini.'],
    '74E97CF7DD469DB3': [-2118, -96, 'Skipoutchou, camp des Goblini', 'dialogue.skipoutchou', null, 'Skipoutchou attend 2 morphines. Porte-les-lui au camp des Goblini.'],
    '7EF891538C7A0155': [-2118, -96, 'Skipoutchou, camp des Goblini', 'dialogue.skipoutchou', null, 'Porte le dossier du labo 7, le journal de l\'opérateur et le kit d\'analyse à Skipoutchou.'],
    // essai du chapitre 4 (21/12) : même défaut que le chapitre 3, aucune étape ici. Lieux relevés sur la carte gelée.
    // Les plaques, l'épreuve du souffle et Hajar changent de lieu selon l'avancée du joueur (FIL.suites, plus bas).
    '5AFEC1D96C7E93F3': [2578, -2010, 'Bouche du tram, Majicavo', null, null, 'Prépare la descente : un masque à gaz, 6 filtres, une lampe, 16 fusées éclairantes ou torches, 16 cordes ou échelles. On descend par la bouche du tram, à Majicavo.', 58],
    '53D24D03300C9A8F': [2502, -2997, 'Station Bancoul, sous Longoni', null, null, 'La station Bancoul est sous Longoni : on y arrive par le tunnel du tram depuis Majicavo, ou par ses escaliers dans Longoni. Fouille le coffre du quai.', 56],
    '3A9B2F03982A532A': [2133, -2768, 'Station des veilleurs', null, null, 'Décroche la plaque des 3 stations sans tuer un seul infecté : Majicavo, Bancoul et la station des veilleurs.', 54],
    '7B7250D709503272': [2135, -2752, 'Mur des visages gris', null, null, 'Le mur des noms est au fond du camp des Enfants du Choléra, à la station des veilleurs. Fouille le coffre à son pied.', 54],
    '36375EC332F2867E': [2120, -2754, 'Le Foundi Flat, station des veilleurs', 'dialogue.le_foundi_flat', null, 'Le Foundi Flat veut savoir ce que tu viens chercher. Va lui répondre.', 54],
    '6D412DF7F17040DB': [2072, -2760, 'Le Nid, au bout du quai', null, null, 'Épreuve du souffle : bois la décoction du Foundi (il la vend 10 bons) à l\'entrée du Nid, puis tiens 30 secondes dedans, sans masque.', 55],
    '285F52D5CAB0AF0B': [2110, -2760, 'Hajar, la rame aux dessins', 'dialogue.hajar', null, 'Hajar veut dessiner dans ton carnet de survivant. Va la voir dans sa rame.', 55],
    '0365BFF187CC6303': [2110, -2760, 'Hajar, la rame aux dessins', null, null, 'Garde sur toi le carnet de Hajar et le dossier du labo 7. Si l\'un des deux est perdu : /objets_perdus.', 55],
    '3F2732E6F1341840': [2110, -2760, 'Hajar, la rame aux dessins', 'dialogue.hajar', null, 'La PAF descend dans les galeries. Retourne voir Hajar, dans sa rame, et décide à qui la confier.', 55],
    '73819ABC084FE688': [2110, -2760, 'Hajar, la rame aux dessins', 'dialogue.hajar', null, 'La PAF descend dans les galeries. Retourne voir Hajar, dans sa rame, et décide à qui la confier.', 55],
    '43DD52F72F246C26': [2110, -2760, 'Hajar, la rame aux dessins', 'dialogue.hajar', null, 'La PAF descend dans les galeries. Retourne voir Hajar, dans sa rame, et décide à qui la confier.', 55],
    '706A4445534DC455': [2110, -2760, 'Hajar, la rame aux dessins', 'dialogue.hajar', null, 'La PAF descend dans les galeries. Retourne voir Hajar, dans sa rame, et décide à qui la confier.', 55],
    '681401614C468910': [2110, -2760, 'Hajar, la rame aux dessins', 'dialogue.hajar', null, 'La PAF descend dans les galeries. Retourne voir Hajar, dans sa rame, et décide à qui la confier.', 55],
    // essai du chapitre 5 (21/12) : aucune étape ici non plus. Lieux relevés sur la carte gelée. La traversée et Kayssi
    // changent de lieu selon ce que le joueur porte et où il se trouve (FIL.suites, plus bas).
    '59990559384B94F7': [3078, -696, 'La barge, quai de Grande-Terre', null, null, 'Acte IV : la radio du Bénara s\'est tue. Tout se joue à Petite-Terre, de l\'autre côté du lagon.', 66],
    '7332D9F934E02B37': [3078, -696, 'La barge, quai de Grande-Terre', null, null, 'Prépare la traversée : 3 bidons d\'essence, 10 rations, 2 trousses de soins et 8 filtres. Le lot part d\'un coup dès que tu portes tout.', 66],
    '260DEED43C02DC33': [3078, -696, 'La barge, quai de Grande-Terre', null, null, 'Traverser vers Petite-Terre, 3 façons : retaper la barge ici (32 lingots de fer, 4 bidons d\'essence, 1 batterie), montrer la montre de Kamel aux Passeurs de la crique des contrebandiers, ou porter 16 poissons séchés et 2 filets à Ichame, au ponton du Sud.', 66],
    '23DE5676485339A9': [3095, -112, 'Crique des contrebandiers', null, null, 'Les Passeurs de la crique prêtent un kwassa à qui porte la montre de Kamel, ou à qui a 2 d\'aura chez eux.', 64],
    '699EF5DA33366EE8': [2532, 5181, 'Ichame, ponton des Pêcheurs du Sud', 'dialogue.jeffrey', null, 'Ichame prête une pirogue contre 16 poissons séchés et 2 filets. Parle-lui avec tout le lot sur toi.', 64],
    '5AB49E6829EAB379': [4177, -498, 'Coffre de la zone grise', null, null, 'Monte un camp avancé à moins de 200 blocs du campus Somaco, hors de ses murs : un lit, un coffre et un feu de camp. L\'archive 30 est dans le coffre au pied de l\'escalier, au sud du campus.', 72],
    '396DA7AECFF1846F': [4270, -708, 'Squelette d\'Idriss, parking du campus', null, null, 'Le badge Somaco est resté au cou d\'un squelette, sur le parking de la grande halle du campus.', 71],
    '7EFAD255B29B4EBA': [4166, -678, 'Coffre-fort de Salto, tour Somaco', 'dialogue.coffre_fort_de_salto', null, 'Le coffre-fort de Salto est dans son bureau, en haut de la tour Somaco. Le code tient en 3 nombres : l\'année de la catastrophe, le numéro du sujet, la fréquence de l\'émetteur.', 83],
    '21D9455054C524BB': [4200, -621, 'Laboratoire central', null, null, 'Le Koro garde le laboratoire central du campus. Abats-le et ramasse le dossier du remède. Mieux vaut y aller à plusieurs.', 69],
    '77620AD34B3B06B8': [487, -4824, 'Bunker de commandement de la PAF', null, null, 'Le journal de Pax est dans son bunker de commandement, loin au nord-ouest de Longoni. Fouille le coffre du fond.', 84],
    '6BCD1A8EB604DCF6': [2360, -3054, 'Brigadière Kayssi, QG de Longoni', 'dialogue.brigadiere_kayssi', null, 'Kayssi veut les cassettes de Salto. Tu peux les lui donner, ou lui montrer le journal de Pax. Elle attend au QG de Longoni et sur le quai de Petite-Terre.', 67],
    '74D7FFD525B59A3E': [232, 1434, 'Émetteur du mont Bénara', 'dialogue.emetteur_du_benara', null, 'Monte à l\'émetteur du mont Bénara avec les cassettes de Salto et lance la vraie bande.', 241]
  },
  zoom: { min: 12, max: 110, glisse: 3.4, arret: 2.8, recul: 4.5 },   // 7/12 : 6 s (4 s, « trop court pour se repérer »)
  etat: {}               // nom -> { cle, depuis (ms de jeu sans avancée), rappels, prochainAppel }
}
try {
  FIL.SQF = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile')
  FIL.Stats = Java.loadClass('net.minecraft.stats.Stats')
} catch (e) {
  FIL.SQF = null
  console.warn('[Atheria fil rouge] FTB Quests absent : ' + e)
}

// identifiant hexadécimal d'un objet FTB (un long ne passe pas en nombre JavaScript sans perte)
function atheriaFilHex(o) {
  return String(o.getCodeString()).toUpperCase()
}

// étape en cours de l'histoire pour ce joueur (son alliance) : { quete, hex, titre, avance } ou null
// Revue du chapitre 1 (11/12, client réel) : juste après le tableau d'échange, deux quêtes s'ouvrent, la corvée (qui
// ouvre la suite) et le Dossier CAF (qui n'ouvre rien). Le HUD montrait la corvée, mais ici on prenait la première
// quête du fichier : le rappel, /objectif et la piste envoyaient le nouveau joueur au « Dossier CAF, maisons de
// Majicavo, à 1091 m ». Deux consignes contraires. Même règle que le HUD maintenant (mod atheria_hud, Quete.java) :
// d'abord les étapes qui font avancer l'histoire (pas facultatives, avec une suite encore fermée, ou voie d'un choix),
// de gauche à droite dans le livre ; les quêtes annexes seulement quand il ne reste qu'elles.
function atheriaFilAvance(q, td) {
  try {
    if (q.isOptional()) return false
    if (q.isExclusiveQuest()) return true
    var suite = false
    q.getDependants().forEach(d => { try { if (!suite && d.getTasksAsList && !td.isCompleted(d) && !td.areDependenciesComplete(d)) suite = true } catch (e) { } })
    return suite
  } catch (e) { return false }
}

function atheriaFilEtape(p) {
  if (!FIL.SQF || !FIL.SQF.INSTANCE) return null
  var f = FIL.SQF.INSTANCE, td = f['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p)
  if (!td) return null
  var avance = 0, connue = null, premiere = null, principale = null, sansLieu = null, rayek = null
  // 25/12 : le livre est commun à l'alliance, le contrôle de Rayek non. Dès qu'un membre l'avait passé, la piste des
  // autres partait vers la Docteure Saouda, dans l'enceinte qui leur reste fermée. Leur étape reste Rayek.
  var sansControle = !!FIL.controle && !p.tags.contains('q_ch1_checkpoint') && !(typeof atheriaProgAncien === 'function' && atheriaProgAncien(p))
  f.getAllChapters().forEach(ch => {
    try { if (atheriaFilHex(ch.getGroup()) != FIL.groupe) return } catch (e) { return }
    var duChapitre = []
    ch.getQuests().forEach(q => {
      q.getTasksAsList().forEach(t => { if (td.isCompleted(t)) avance++ })
      if (sansControle && !rayek && td.isCompleted(q) && atheriaFilHex(q) == FIL.controle) rayek = { quete: q, hex: FIL.controle }
      if (td.isCompleted(q) || !td.canStartTasks(q)) return
      var hex = atheriaFilHex(q)
      if (!premiere) premiere = { quete: q, hex: hex }
      // étape de l'histoire sans lieu (la radio, les échantillons) : elle passe avant une annexe qui a un lieu
      if (!FIL.etapes[hex]) { if (!sansLieu && atheriaFilAvance(q, td)) sansLieu = { quete: q, hex: hex }; return }
      if (!connue) connue = { quete: q, hex: hex }
      if (!principale && atheriaFilAvance(q, td)) duChapitre.push({ quete: q, hex: hex, x: Number(q.getX()), y: Number(q.getY()) })
    })
    if (!principale && duChapitre.length) {
      duChapitre.sort((a, b) => a.x != b.x ? a.x - b.x : a.y - b.y)
      principale = duChapitre[0]
    }
  })
  var e = rayek || principale || sansLieu || connue || premiere
  if (!e) return { quete: null, hex: '', titre: '', avance: avance }
  var titre = ''
  try { titre = String(e.quete.getTitle().getString()).replace(/§./g, '') } catch (x) {}
  e.titre = titre
  e.avance = avance
  return e
}

// Revue du chapitre 2 (12/12) : les rappels, les appels de PNJ et le zoom devaient s'arrêter après 6 heures de jeu.
// Deux constats au banc : 1) la lecture du temps de jeu échouait en silence (p.getStats() rend l'objet KubeJS
// PlayerStatsJS, qui n'a pas getValue), donc la limite n'a jamais joué ; 2) si on la réparait telle quelle, avec un
// chapitre ouvert par semaine (Mika 12/12), tout joueur arrivant au chapitre 2 aurait déjà dépassé 6 heures et
// n'aurait plus aucun rappel, pile quand l'histoire l'envoie pour la première fois loin de Longoni.
// La lecture est réparée (p.stats.playTime) et les 6 heures se comptent par chapitre : le compteur repart quand
// l'étape en cours change de chapitre.
function atheriaFilJeu(p) {
  try { var t = Number(p.stats.playTime); if (!isNaN(t)) return t } catch (e) {}
  return 0
}

// à appeler avec l'étape en cours : note le chapitre et fait repartir le compteur quand il change
function atheriaFilChapitre(p, e) {
  try {
    if (!e || !e.quete) return
    var ch = atheriaFilHex(e.quete.getChapter()), d = p.persistentData
    if (String(d.getString('atheria_fil_chapitre') || '') == ch) return
    d.putString('atheria_fil_chapitre', ch)
    d.putInt('atheria_fil_debut', atheriaFilJeu(p))
  } catch (x) { console.warn('[Atheria fil rouge] chapitre : ' + x) }
}

function atheriaFilDispo(p) {
  if (p.isSpectator() || p.isCreative()) return false
  if (('' + p.level.dimension) === 'atheria_arene:arene') return false   // arène du tournoi : ni rappel d'objectif ni plan de repérage (film du PC, 25/12)
  if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return false
  if (typeof atheriaDidaPret === 'function' && !atheriaDidaPret(p)) return false
  var debut = 0
  try { debut = p.persistentData.getInt('atheria_fil_debut') } catch (e) {}
  if (atheriaFilJeu(p) - debut > FIL.maxJeuTicks) return false
  return true
}

function atheriaFilDistance(p, l) {
  var dx = l[0] + 0.5 - p.x, dz = l[1] + 0.5 - p.z
  return Math.round(Math.sqrt(dx * dx + dz * dz))
}

// point visé : le PNJ s'il est chargé (sa tête), sinon le sol du lieu + 1,6
// Ce que la caméra doit montrer : [x, y des yeux, z, avant x, avant z] (avant = d'où l'on regarde la cible).
// Retours de Mika (6/12, bêta) : « les cinématiques ne montrent pas de manière correcte ce qui doit être vu ».
// Causes trouvées sur la vraie carte : la hauteur des lieux venait de la carte des hauteurs (le toit des conteneurs pour
// le tableau du marché gris, -64 quand le tronçon n'était pas chargé), le regard du PNJ variait avec ses gestes, et le
// vol de caméra passait en hauteur, au-dessus des toits, loin de ce qu'il fallait voir. Désormais : hauteur donnée à la
// main (l[6]) pour les lieux, place et orientation fixes des PNJ (atheria_pnj_quete.js), et un plan composé à la main.
function atheriaFilCible(p, l) {
  var pnj = null
  if (l[3]) {
    var best = 1e9
    p.level.getEntities(p, p.getBoundingBox().inflate(FIL.zoom.max + 10)).forEach(x => {
      if (!x.tags.contains(l[3])) return
      var d = x.distanceTo(p)
      if (d < best) { best = d; pnj = x }
    })
  }
  var dx = p.x - (l[0] + 0.5), dz = p.z - (l[1] + 0.5), dl = Math.sqrt(dx * dx + dz * dz) || 1
  if (pnj) {
    // 7/12 (banc + vidéo PC : Mzé de profil, Rayek de dos) : l'orientation de sa tête, celle que les joueurs voient
    // (Mzé regarde à 90 alors que sa place dit 0 ; le forcer côté serveur ne passe pas chez les clients). Le zoom part à
    // 12 m au moins, donc pas pendant un salut à un joueur tout proche. Sa place seulement à défaut.
    var yaw = null
    try { yaw = Number(pnj.getYHeadRot()) } catch (e) { }
    if (yaw == null || isNaN(yaw)) { try { yaw = Number(pnj.getYRot()) } catch (e) { } }
    if ((yaw == null || isNaN(yaw)) && typeof PNJQ === 'object') PNJQ.places.forEach(pl => { if (pl[0] == l[3] && Math.abs(pl[1] - pnj.x) < 6 && Math.abs(pl[3] - pnj.z) < 6) yaw = pl[4] })
    if (yaw == null || isNaN(yaw)) yaw = 0
    var a = yaw * Math.PI / 180
    return [pnj.x, pnj.y + 1.55, pnj.z, -Math.sin(a), Math.cos(a), true]
  }
  // PNJ pas encore chargé chez le serveur : sa place fixe (atheria_pnj_quete.js), à hauteur de ses yeux
  if (l[3] && typeof PNJQ === 'object') {
    var pl = null
    PNJQ.places.forEach(q => { if (q[0] == l[3] && Math.abs(q[1] - l[0]) < 12 && Math.abs(q[3] - l[1]) < 12) pl = q })
    if (pl) { var b = pl[4] * Math.PI / 180; return [pl[1], pl[2] + 1.55, pl[3], -Math.sin(b), Math.cos(b), true] }
  }
  var y = l[6]
  if (y == null) {
    var sol = lcSol(p.level, l[0], l[1])
    if (sol <= -60) return null   // tronçon pas chargé : on ne sait pas où regarder, pas de zoom
    y = sol + 1.6
  }
  // un tableau, un panneau : on le regarde de face (propriété « facing » du bloc visé)
  try {
    var st = p.level.getBlockState(new FIL.BlockPos(l[0], Math.floor(y), l[1]))
    var f = null
    st.getProperties().forEach(pr => { if (String(pr.getName()) == 'facing') f = String(st.getValue(pr)) })
    var dirs = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }
    if (f && dirs[f]) return [l[0] + 0.5, y, l[1] + 0.5, dirs[f][0], dirs[f][1], false, true]   // petit objet de face
  } catch (e) { }
  return [l[0] + 0.5, y, l[1] + 0.5, dx / dl, dz / dl]
}

// Pour un plan composé, plus strict que lcLibre : un bloc compte dès qu'il se voit (forme visible), même sans collision
// (décor, pancartes, plantes hautes) ; seul le bloc de lumière invisible est transparent. Sinon la caméra se posait dans
// un décor ou regardait un tableau par derrière (essai sur la vraie carte, 6/12).
function atheriaFilPlein(level, x, y, z) {
  var pos = new FIL.BlockPos(Math.floor(x), Math.floor(y), Math.floor(z))
  var st = level.getBlockState(pos)
  if (st.isAir() || String(st.getBlock().getDescriptionId()) == 'block.minecraft.light') return false
  if (!st.getFluidState().isEmpty()) return true
  return !st.getShape(level, pos).isEmpty()
}
function atheriaFilLibre(level, p) {
  var m = 0.35
  return !atheriaFilPlein(level, p[0], p[1], p[2]) && !atheriaFilPlein(level, p[0] + m, p[1], p[2]) && !atheriaFilPlein(level, p[0] - m, p[1], p[2]) &&
    !atheriaFilPlein(level, p[0], p[1] + m, p[2]) && !atheriaFilPlein(level, p[0], p[1] - m, p[2]) &&
    !atheriaFilPlein(level, p[0], p[1], p[2] + m) && !atheriaFilPlein(level, p[0], p[1], p[2] - m)
}
function atheriaFilVoit(level, a, b) {
  var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  var n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy + dz * dz) / 0.12))   // pas fin : une vitre (2 pixels) se voyait au travers (essai du 6/12)
  for (var i = 0; i <= n; i++) if (!atheriaFilLibre(level, [a[0] + dx * i / n, a[1] + dy * i / n, a[2] + dz * i / n])) return false
  return true
}

// Le plan de la cible : la caméra devant elle (de face d'abord, puis de plus en plus de côté, faute de place), à hauteur d'homme, qui
// avance doucement de 0,9 bloc ; tout le trajet dans l'air et rien entre la caméra et la cible.
function atheriaFilPlan(level, C, lieu) {
  // un PNJ en plan taille ; un lieu (tableau, panneau, mur) un peu plus large et un peu plus haut, pour le voir en entier
  // 7/12 (Rayek filmé de dos sur le PC) : un PNJ se filme de face ou de trois quarts, jamais de dos ; un lieu, de partout
  var angles = lieu ? [0, 25, -25, 50, -50, 75, -75, 105, -105, 135, -135, 165, -165] : [0, 20, -20, 40, -40, 60, -60, 80, -80]
  // 7/12 (vidéo PC v2 : au marché gris, un mur de bois, pas de tableau reconnaissable) : un petit objet de face
  // (tableau, panneau : C[6]) se filme de près, presque à sa hauteur, pour remplir l'image
  var petit = !!C[6]
  var dists = petit ? [3.0, 3.8, 2.4, 4.6] : lieu ? [5.6, 4.6, 3.6, 2.8] : [3.6, 4.6, 2.8, 5.6, 2.2]
  // 7/12 (entrepôt de la PAF : caisses devant le coffre) : un lieu encombré se filme aussi d'un peu plus haut, en plongée
  var hauteurs = petit ? [0.35, 0.9, 1.6] : lieu ? [0.9, 1.9, 2.9] : [0.75]   // PNJ : un peu au-dessus des yeux, pour voir par-dessus un comptoir (Eniy, 6/12)
  // 8/12 (vidéo PC v3 : Kayssi de trois quarts dos, Kamel de profil) : pour un PNJ, la face d'abord, quitte à
  // filmer plus près ; l'angle ne s'ouvre que si aucune distance ne passe de face (bureau, cellule étroite)
  var nA = angles.length, nD = dists.length
  for (var ih = 0; ih < hauteurs.length; ih++) for (var j = 0; j < nA * nD; j++) {
    var d = lieu ? Math.floor(j / nA) : j % nD, i = lieu ? j % nA : Math.floor(j / nD)
    var h = hauteurs[ih]
    var a = angles[i] * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a)
    var vx = C[3] * ca - C[4] * sa, vz = C[3] * sa + C[4] * ca
    var R = dists[d]
    var A = [C[0] + vx * (R + 0.9), C[1] + h, C[2] + vz * (R + 0.9)]
    var B = [C[0] + vx * R, C[1] + h - 0.15, C[2] + vz * R]
    var k = petit ? 1.05 : lieu ? 1.2 : 0.4   // un lieu est souvent un bloc (tableau, panneau) : on vise devant ; un PNJ, presque ses yeux
    var vise = [C[0] + vx * k, C[1] + (ih > 0 && !petit ? 0.9 : 0), C[2] + vz * k]
    if (atheriaFilVoit(level, A, B) && atheriaFilVoit(level, A, vise) && atheriaFilVoit(level, B, vise)) return { A: A, B: B, vise: vise }
  }
  return null
}

// PNJ à montrer avec le lieu (l[7]) : l'entité chargée, sinon sa place fixe ; [x, yeux, z]
function atheriaFilSecond(p, tag) {
  var e = null, best = 1e9
  p.level.getEntities(p, p.getBoundingBox().inflate(FIL.zoom.max + 10)).forEach(x => {
    if (!x.tags.contains(tag)) return
    var d = x.distanceTo(p)
    if (d < best) { best = d; e = x }
  })
  var r = null
  if (typeof PNJQ === 'object') PNJQ.places.forEach(q => {
    if (q[0] != tag) return
    if (e && (Math.abs(q[1] - e.x) > 6 || Math.abs(q[3] - e.z) > 6)) return
    var b = q[4] * Math.PI / 180
    r = [e ? e.x : q[1], (e ? e.y : q[2]) + 1.55, e ? e.z : q[3], -Math.sin(b), Math.cos(b), true]
  })
  if (!r && e) { var a = Number(e.getYHeadRot()) * Math.PI / 180; r = [e.x, e.y + 1.55, e.z, -Math.sin(a), Math.cos(a), true] }
  return r
}

// Plan « par-dessus l'épaule » du PNJ qui tient le lieu (Eniy devant son marché) : lui au premier plan, le lieu derrière.
function atheriaFilPlanEpaule(level, T, E2) {
  var dx = E2[0] - T[0], dz = E2[2] - T[2], d = Math.sqrt(dx * dx + dz * dz) || 1
  var ux = dx / d, uz = dz / d
  var cotes = [1, -1]
  for (var c = 0; c < cotes.length; c++) for (var r = 2.6; r <= 4.2; r += 0.8) {
    var lx = -uz * cotes[c] * 1.3, lz = ux * cotes[c] * 1.3
    var A = [E2[0] + ux * (r + 0.6) + lx, E2[1] + 0.45, E2[2] + uz * (r + 0.6) + lz]
    var B = [E2[0] + ux * r + lx, E2[1] + 0.35, E2[2] + uz * r + lz]
    // regard : entre le PNJ et le lieu, plus près du PNJ, pour qu'ils tiennent tous deux dans l'image
    var vise = [E2[0] - ux * Math.min(4, d * 0.3), (E2[1] + T[1]) / 2, E2[2] - uz * Math.min(4, d * 0.3)]
    if (atheriaFilVoit(level, A, B) && atheriaFilVoit(level, A, vise) && atheriaFilVoit(level, B, vise) && atheriaFilVoit(level, B, [T[0] + ux * 1.2, T[1], T[2] + uz * 1.2]))
      return { A: A, B: B, vise: vise }
  }
  // sinon un plan d'ensemble : la caméra recule jusqu'à voir les deux à la fois (le plus près possible)
  var M = [(T[0] + E2[0]) / 2, (T[1] + E2[1]) / 2, (T[2] + E2[2]) / 2]
  var ft = [T[0] + (T[3] || 0) * 1.2, T[1], T[2] + (T[4] || 0) * 1.2]
  for (var R = Math.max(6, d * 0.7); R <= Math.max(16, d * 1.3); R += 2) for (var h = 1.5; h <= 4.5; h += 1.5) for (var a = 0; a < 360; a += 20) {
    var ar = a * Math.PI / 180, vx = Math.cos(ar), vz = Math.sin(ar)
    var A2 = [M[0] + vx * (R + 0.6), M[1] + h + 0.1, M[2] + vz * (R + 0.6)]
    var B2 = [M[0] + vx * R, M[1] + h, M[2] + vz * R]
    if (atheriaFilVoit(level, A2, B2) && atheriaFilVoit(level, B2, ft) && atheriaFilVoit(level, B2, [E2[0], E2[1], E2[2]]) && atheriaFilVoit(level, A2, M))
      return { A: A2, B: B2, vise: M }
  }
  return null
}

// Retours de Mika sur les essais du 6/12 : « on ne voit pas Eniy », « la caméra avait trop de mouvements brusques et
// rapides ». Règle des cinématiques (Mika 3/12) : caméra lente, 1 à 5 blocs/s, rotation douce, jamais de virage sec.
// Le zoom est donc un seul plan posé : la vue du joueur s'assombrit sans bouger, puis un plan fixe sur la cible (avec le
// PNJ qui la tient, quand il y en a un), qui avance d'à peine un demi-bloc en 4 s, et fondu retour au joueur.
function atheriaFilScenario(p, l) {
  var level = p.level, P = [p.x, p.y, p.z], C = atheriaFilCible(p, l)
  if (!C) return null
  var rel = v => [lcR(v[0] - P[0]), lcR(v[1] - P[1]), lcR(v[2] - P[2])]
  var dx = C[0] - P[0], dz = C[2] - P[2], dh = Math.sqrt(dx * dx + dz * dz)
  if (dh < FIL.zoom.min || dh > FIL.zoom.max) return null
  // la cible doit être affichée chez le joueur : au-delà de sa distance d'affichage, la caméra filmait le vide
  // (tronçons pas encore chargés, coupe du monde à l'écran ; essai du 6/12 avec une distance de 5)
  var vd = 32
  try { vd = Number(p.clientInformation().viewDistance()) } catch (e) { }
  if (dh > (vd - 1.5) * 16) return null
  var plan = null
  if (l[7]) {
    // Mika 6/12 : « on ne voit pas Eniy ». Le PNJ qui tient le lieu est toujours à l'image : avec le lieu si un plan
    // les montre tous les deux, sinon lui seul, de face (le texte dit où est le lieu).
    var E2 = atheriaFilSecond(p, l[7])
    if (E2) { plan = atheriaFilPlanEpaule(level, C, E2); if (!plan) plan = atheriaFilPlan(level, E2, false) }
  }
  if (!plan) plan = atheriaFilPlan(level, C, !C[5])
  // 8/12 (vidéo PC v3-v4 : entrepôt de la PAF refusé) : un petit objet entouré de caisses n'a pas de place de près ;
  // on le filme alors comme un lieu (plus loin, de plus haut, de tous les côtés), plutôt que pas du tout
  if (!plan && C[6]) plan = atheriaFilPlan(level, C.slice(0, 6), true)
  if (!plan) return null
  // départ : la vue du joueur telle quelle (yeux, même direction), immobile pendant le fondu au noir
  var reg = lcRegard(p), ya = reg[0] * Math.PI / 180, pa = reg[1] * Math.PI / 180
  var oeil = [P[0] + Math.sin(ya) * 1.6, P[1] + 2.0, P[2] - Math.cos(ya) * 1.6]   // derrière l'épaule, comme la vue du jeu
  var devant = [oeil[0] - Math.sin(ya) * Math.cos(pa) * 6, oeil[1] - Math.sin(pa) * 6, oeil[2] + Math.cos(ya) * Math.cos(pa) * 6]
  var noir = 0.7, vue = FIL.zoom.glisse + FIL.zoom.arret, total = noir + vue   // 7/12 : 6,2 s de vue (4,2 avant)
  // Revue du prologue (11/12, client réel) : avec « origine: 'joueur' », le client replaçait le plan par rapport à SA
  // position au moment où le paquet arrivait. Un joueur qui marche a déjà avancé (retard réseau + image) : toute la
  // caméra glissait d'autant, et le plan de Rayek montrait un mur sur la moitié de l'image. L'origine est maintenant
  // le point exact où le serveur a calculé le plan : le cadrage ne dépend plus de ce que fait le joueur.
  var base = { _aide: 'Zoom de repérage du fil rouge (kubejs/server_scripts/atheria_fil_rouge.js) pour ' + p.username,
    passable: 'toujours', origine: [P[0], P[1], P[2]], attente: 0, entree: 0.5, bandes: true, debut_noir: false, eviter_sol: false, montrer_joueur: true,
    plans: [
      { duree: noir, doux: true, regard: rel(devant), points: [{ pos: rel(oeil) }, { pos: rel(oeil) }] },
      { duree: vue, doux: true, regard: rel(plan.vise), points: [{ pos: rel(plan.A) }, { pos: rel(plan.B) }] }
    ],
    evenements: [
      { t: 0, fondu: 'fermeture', duree: noir },
      { t: noir, fondu: 'ouverture', duree: 0.9 },
      { t: lcR(total - 0.9), fondu: 'fermeture', duree: 0.9 }
    ] }
  return { duree: total, s: base, B: plan.B }
}

// 7/12 (joueurs qui lisent peu : « la cible ne se reconnaît pas ») : la cible du zoom luit d'un contour or le temps
// du plan et de l'indice. PNJ : contour de son entité. Objet (tableau, panneau…) : une copie lumineuse du bloc posée
// pile dessus (block_display, contour or), retirée ensuite. Rien n'est modifié dans le monde.
FIL.NbtUtils = Java.loadClass('net.minecraft.nbt.NbtUtils')
function atheriaFilLueur(p, l, duree) {
  var srv = p.server, ticks = Math.ceil((duree + 7) * 20)
  if (l[3]) {
    p.level.getEntities(p, p.getBoundingBox().inflate(FIL.zoom.max + 10)).forEach(x => {
      if (!x.tags.contains(l[3])) return
      srv.runCommandSilent('effect give ' + String(x.uuid) + ' minecraft:glowing ' + Math.ceil(ticks / 20) + ' 0 true')
    })
    return
  }
  // 8/12 (vidéo PC v3) : la copie lumineuse devenait un carré noir pendant le fondu de sortie : retirée juste avant
  var fin = Math.max(20, Math.floor((duree - 1.0) * 20))
  var blocs = [], z = FIL.lueurZones[l[2]]
  if (z) {
    // un grand lieu (le mur est) : toute la face du mur visée luit, d'un seul contour (60 blocs au plus)
    for (var x = z[0]; x <= z[3]; x++) for (var y = z[1]; y <= z[4]; y++) for (var w = z[2]; w <= z[5]; w++) if (blocs.length < 60) blocs.push(new FIL.BlockPos(x, y, w))
  } else if (l[6] != null) blocs.push(new FIL.BlockPos(l[0], Math.floor(l[6]), l[1]))
  var dim = String(p.level.dimension), n = 0
  blocs.forEach(bp => {
    var st = p.level.getBlockState(bp)
    if (st.isAir()) return
    var etat = String(FIL.NbtUtils.writeBlockState(st)), o = 0.01, k = '1.02f'
    // 8/12 (entrepôt de la PAF : coffre Lootr, aucun contour) : un coffre est dessiné à part (pas de modèle de bloc), sa
    // copie ne se voit pas : un cube de verre à sa taille porte le contour à sa place
    var rendu = ''; try { rendu = String(st.getRenderShape()) } catch (e) { }
    if (rendu && rendu != 'MODEL') { etat = '{Name:"minecraft:glass"}'; o = -0.06; k = '0.88f' }
    srv.runCommandSilent('execute in ' + dim + ' run summon minecraft:block_display ' + (bp.x - o) + ' ' + (bp.y - (o > 0 ? o : 0)) + ' ' + (bp.z - o) +
      ' {block_state:' + etat + ',Glowing:1b,glow_color_override:15779678,Tags:["fil_lueur"],transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[0f,0f,0f],scale:[' + k + ',' + k + ',' + k + ']}}')
    n++
  })
  if (!n) return
  var c = blocs[0], rayon = z ? 12 : 2
  srv.scheduleInTicks(fin, () => srv.runCommandSilent('execute in ' + dim + ' run kill @e[type=minecraft:block_display,tag=fil_lueur,x=' + c.x + ',y=' + c.y + ',z=' + c.z + ',distance=..' + rayon + ']'))
}
// lieux trop grands pour un seul bloc : boîte [x1, y1, z1, x2, y2, z2] de la face qui doit luire, par nom de lieu
FIL.lueurZones = {
  'Chantier du mur est': [2624, 66, -3058, 2624, 71, -3052],
  'Mur est de Longoni': [2624, 66, -3058, 2624, 71, -3052]
}

// lance le zoom de repérage ; renvoie true s'il est parti
function atheriaFilZoom(p, e) {
  if (typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) return false   // pas de zoom pendant l'attaque de Longoni
  if (typeof atheriaRallyePris === 'function' && atheriaRallyePris(p)) return false     // ni pour un joueur pris par le rallye
  if (typeof atheriaChmPris === 'function' && atheriaChmPris(p)) return false           // ni pendant la nuit du CHM, sur son terrain
  // pas de plan de repérage vers un coffre à fouiller (PR 90) : seulement vers les lieux fixes de l'histoire
  var l = FIL.etapes[e.hex] ? atheriaFilLieu(p, e.hex) : null
  if (!l || typeof ZOOM !== 'object' || typeof lcChemin !== 'function') return false
  // étape en cours loin du PNJ (corvée) ou choix entre deux PNJ : pas de plan qui désigne l'un des deux
  if (!e.force && atheriaFilEnCours(p, e.hex)) return false
  if (ZOOM.Protection.protege(p) || p.isPassenger() || p.isInWater() || !p.onGround()) return false
  // un coffre, un four, un établi ouvert : pas de plan par-dessus (il se jouerait derrière l'écran)
  try { if (p.containerMenu != p.inventoryMenu) return false } catch (e0) { }
  // une leçon du didacticiel vient de s'afficher (bannière de 10 s) : le zoom attend qu'elle soit partie
  try { if (typeof DIDA !== 'undefined' && DIDA.dernier[p.username] && Date.now() - DIDA.dernier[p.username] < 10000) return false } catch (e1) { }
  if (!p.level.getEntitiesOfClass(ZOOM.Monstre, p.getBoundingBox().inflate(12)).isEmpty()) return false
  // 7/12 (vidéo PC v2, Saouda de nuit) : à la tombée de la nuit, le bandeau « NUIT DE HORDE » et l'alerte rouge
  // tombaient en même temps que le zoom. Pas de zoom pendant le crépuscule (environ 90 s) : il part juste après.
  var heure = Number(p.level.getDayTime()) % 24000
  if (heure >= 12000 && heure < 13800) return false
  var r = atheriaFilScenario(p, l)
  if (!r) return false
  // 7/12 (vidéo PC v2 : Mzé de profil) : son geste en cours (forger, faire le guet…) le tourne : coupé, puis un signe
  // de la main vers la caméra quand l'image arrive sur lui (atheria_pnj_ambiance.js n'en relance pas pendant une
  // cinématique). 8/12 (vidéo PC v3 : Kayssi de trois quarts dos, Kamel de profil) : il est aussi tourné vers la caméra.
  // setYRot seul ne tient pas (Easy NPC rend la tête au corps) : les champs du corps et de la tête (pnjqTourner).
  if (l[3] && typeof atheriaEmoteJouer === 'function') {
    try {
      p.level.getEntities(p, p.getBoundingBox().inflate(FIL.zoom.max + 10)).forEach(x => {
        if (!x.tags.contains(l[3])) return
        if (r.B && typeof pnjqTourner === 'function') pnjqTourner(x, Math.atan2(-(r.B[0] - x.x), r.B[2] - x.z) * 180 / Math.PI)
        atheriaEmoteJouer(x, 'stop', 0, 0)
        p.server.scheduleInTicks(Math.ceil((r.duree - FIL.zoom.arret) * 20), () => { try { if (x.isAlive()) atheriaEmoteJouer(x, 'sp_faire_signe', 0, 0) } catch (e2) { } })
      })
    } catch (er) { }
  }
  // 7/12 : Saouda, Kayssi, Eniy filmés dans le noir. Lieu sombre : vision de nuit le temps du plan (retirée pendant le
  // fondu de sortie, avant que l'image revienne au joueur ; rien si le joueur en avait déjà une ; 30 s données, car sous
  // 10 s restantes la vision de nuit clignote)
  try {
    var C0 = atheriaFilCible(p, l)
    var lum = C0 ? p.level.getMaxLocalRawBrightness(new FIL.BlockPos(Math.floor(C0[0]), Math.floor(C0[1]), Math.floor(C0[2]))) : 15
    if (lum < 13 && !p.hasEffect(FIL.NuitVue)) {
      var nomV = String(p.username), srv = p.server
      srv.runCommandSilent('effect give ' + nomV + ' minecraft:night_vision 30 0 true')
      srv.scheduleInTicks(Math.max(1, Math.floor((r.duree - 0.5) * 20)), () => srv.runCommandSilent('effect clear ' + nomV + ' minecraft:night_vision'))
    }
  } catch (er) { console.warn('[Atheria fil rouge] lumière : ' + er) }
  try { atheriaFilLueur(p, l, r.duree) } catch (er) { console.warn('[Atheria fil rouge] lueur : ' + er) }
  var json = JSON.stringify(r.s), nom = 'fil_' + ('' + p.username).toLowerCase()
  ZOOM.Donnees.CINEMATIQUES.put(nom, new ZOOM.Cine(json, r.duree, 'toujours', ZOOM.JsonParser.parseString(json).getAsJsonObject()))
  if (!ZOOM.Protection.lancerCinematique(p, nom)) return false
  if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, 1)
  // la consigne, comme pour le chien : même police, même bandeau, même place (atheria_indice.js côté client) ;
  // elle reste un peu après le zoom, le temps de la lire en reprenant la main
  // comme le chien : la ligne arrive quand le joueur retrouve sa vue (fin du zoom), 6,5 s
  // 25/12 : les consignes longues (plus de 80 caractères) restent plus longtemps : 6,5 s ne laissaient pas le temps de lire les 124 de la caisse de médicaments
  p.sendData('atheria_indice', { texte: l[5] || l[2], delai: r.duree + 0.6, duree: Math.max(6.5, 2 + String(l[5] || l[2]).length / 18) })
  // puis la piste lumineuse au sol, du joueur vers le lieu, dès que la cinématique a rendu la main
  var nomJ = String(p.username), hex = e.hex, server = p.server
  var essai = n => server.scheduleInTicks(n == 0 ? Math.ceil(r.duree * 20) + 14 : 10, () => {
    var q = server.getPlayerList().getPlayerByName(nomJ)
    if (!q) return
    if (ZOOM.Protection.protege(q)) { if (n < 12) essai(n + 1); return }
    atheriaFilPiste(q, hex)
  })
  essai(0)
  console.info('[Atheria fil rouge] ' + p.username + ' : zoom sur ' + l[2])
  return true
}

// PISTE LUMINEUSE (Mika 6/12 : « en plus du /objectif, quelque chose de plus intuitif encore ») : des points de lumière
// ambre se posent au sol, l'un après l'autre, du joueur vers le lieu, sur une trentaine de blocs, visibles par lui seul.
// Dans Longoni elle suit les rues (réseau de marche des habitants : pas à travers les murs) ; ailleurs, la ligne droite
// posée sur le terrain. Elle part : quand le joueur maintient Tab (l'objectif du HUD s'affiche déjà sur Tab ; la piste
// s'y ajoute, au plus toutes les 3,5 s) ; et, pendant les quêtes d'introduction seulement (atheriaFilIntro), à la fin
// du zoom de repérage, à chaque rappel et toutes les 40 s.
FIL.BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
FIL.NuitVue = Java.loadClass('net.minecraft.world.effect.MobEffects').NIGHT_VISION
FIL.piste = { longueur: 34, pas: 1.4, derniere: {} }

function atheriaFilSolPiste(level, x, y, z) {
  // sol marchable le plus proche de y (6 blocs au-dessus, 8 en dessous) : un bloc plein surmonté de 2 blocs libres
  var bx = Math.floor(x), bz = Math.floor(z), by = Math.floor(y)
  for (var k = 0; k <= 8; k++) {
    var cands = k == 0 ? [by] : [by + k, by - k]
    for (var c = 0; c < cands.length; c++) {
      var yy = cands[c]
      if (k > 6 && yy > by) continue
      var bp = new FIL.BlockPos(bx, yy - 1, bz)
      if (level.getBlockState(bp).isAir()) continue
      if (!level.getBlockState(bp.above()).getCollisionShape(level, bp.above()).isEmpty()) continue
      if (!level.getBlockState(bp.above(2)).getCollisionShape(level, bp.above(2)).isEmpty()) continue
      return yy
    }
  }
  return null
}

// points de passage : rues de Longoni si le joueur et le lieu sont sur le réseau, sinon ligne droite
function atheriaFilPassages(p, l) {
  var pts = [[p.x, p.y, p.z]]
  var v = (typeof HAB === 'object' && HAB.villes) ? HAB.villes.longoni : null
  if (v && v.reseau && typeof atheriaHabEtapeReseau === 'function') {
    // 19/12 (Mika : « le point s'affiche tout en haut ») : la hauteur donnée à la main d'abord ; celle de la carte des
    // hauteurs est le toit du conteneur pour le tableau d'échange, et la piste finissait dessus
    var ty = l[6] != null ? Math.floor(l[6]) : lcSol(p.level, l[0], l[1])
    var cur = { x: p.x, y: p.y, z: p.z }, parcouru = 0
    for (var i = 0; i < 6 && parcouru < FIL.piste.longueur + 10; i++) {
      var nx = atheriaHabEtapeReseau(v, cur, l[0] + 0.5, ty, l[1] + 0.5, false)
      if (!nx) break
      var q = [nx[0] + 0.5, nx[1], nx[2] + 0.5], o = pts[pts.length - 1]
      parcouru += Math.sqrt((q[0] - o[0]) * (q[0] - o[0]) + (q[2] - o[2]) * (q[2] - o[2]))
      pts.push(q); cur = { x: q[0], y: q[1], z: q[2] }
    }
    if (pts.length > 1) { pts.push([l[0] + 0.5, ty, l[1] + 0.5]); return pts }
  }
  pts.push([l[0] + 0.5, p.y, l[1] + 0.5])
  return pts
}

// 8/12 (test nouveau joueur, Mika : « un joueur qui lit peu ou pas du tout ») : les étapes « fouille les coffres »
// (batterie, bidon, photo du bouchon, papiers du dossier CAF, antifongique : atheria_quetes_pitie.js) n'avaient pas de lieu,
// donc ni piste ni distance. Leur lieu devient le coffre Lootr le plus proche que le joueur n'a pas encore ouvert (près
// d'une épave pour la photo du bouchon), cherché dans les tronçons chargés autour de lui.
FIL.fouille = { rayon: 4, cache: {}, ms: 8000 }
function atheriaFilFouille(p, hex) {
  if (typeof PITIE !== 'object' || typeof pitieManque !== 'function') return null
  var r = null
  PITIE.regles.forEach(x => { if (!r && x[0] == hex && pitieManque(p, x) > 0) r = x })
  if (!r) return null
  var nom = String(p.username), c = FIL.fouille.cache[nom], maint = Date.now()
  if (c && c.hex == hex && c.t > maint - FIL.fouille.ms) return c.l
  var vus = String(p.persistentData.getString(PITIE.vus) || ''), lv = p.level, src = lv.getChunkSource()
  var epaves = []
  if (r[5] && r[5].pres) {
    var AABB = Java.loadClass('net.minecraft.world.phys.AABB'), R = FIL.fouille.rayon * 16 + 32
    lv.getEntities(null, new AABB(p.x - R, p.y - 24, p.z - R, p.x + R, p.y + 24, p.z + R)).forEach(e => { if (String(e.type) == r[5].pres) epaves.push([e.x, e.z]) })
  }
  var mieux = null, cx0 = Math.floor(p.x) >> 4, cz0 = Math.floor(p.z) >> 4, n = FIL.fouille.rayon
  for (var cx = cx0 - n; cx <= cx0 + n; cx++) for (var cz = cz0 - n; cz <= cz0 + n; cz++) {
    var ch = src.getChunkNow(cx, cz)
    if (!ch) continue
    ch.getBlockEntities().values().forEach(be => {
      var cle = null
      try { cle = String(be.getInfoUUID()).substring(0, 13) } catch (e) { return }
      if (!cle || vus.indexOf(cle) >= 0) return
      var bp = be.getBlockPos(), dx = bp.x + 0.5 - p.x, dz = bp.z + 0.5 - p.z, d = dx * dx + dz * dz + (bp.y - p.y) * (bp.y - p.y) * 4
      // la photo du bouchon : un coffre près d'une épave compte comme 4 fois plus proche
      if (epaves.some(v => (v[0] - bp.x) * (v[0] - bp.x) + (v[1] - bp.z) * (v[1] - bp.z) < r[5].rayon * r[5].rayon)) d /= 16
      if (!mieux || d < mieux.d) mieux = { d: d, x: bp.x, y: bp.y, z: bp.z }
    })
  }
  var l = mieux ? [mieux.x, mieux.z, 'Coffre à fouiller', null, null, '', mieux.y + 0.5] : null
  FIL.fouille.cache[nom] = { hex: hex, t: maint, l: l }
  return l
}

// Mika 18/12 : « La traînée jaune (...) sans qu'on appuie sur TAB doit s'afficher automatiquement comme un rappel
// uniquement pour les quêtes introductives, ensuite quand le joueur aura terminé, il devra appuyer sur TAB ».
// Les quêtes d'introduction vont de la première connexion à la fin du tour de Longoni (Rayek, Saouda, Mzé Chébani,
// Eniy, le tableau d'échange : tag q_ch1_tableau, posé à l'ouverture du tableau). Pendant ce temps la piste part
// toute seule (fin d'un zoom, rappel, changement de lieu, et toutes les 40 s près de l'étape). Ensuite elle ne part
// plus que sur demande : Tab maintenu (demande = true).
function atheriaFilIntro(p) {
  try { return !p.tags.contains('q_ch1_tableau') } catch (e) { return false }
}

function atheriaFilPiste(p, hex, demande) {
  if (!demande && !atheriaFilIntro(p)) return false
  var l = atheriaFilLieu(p, hex)
  if (!l || p.isPassenger() || (typeof ZOOM === 'object' && ZOOM.Protection.protege(p))) return false
  if (atheriaFilDistance(p, l) < (FIL.etapes[hex] ? 6 : 2)) return false
  var nomJ = String(p.username), maint = Date.now()
  if ((FIL.piste.derniere[nomJ] || 0) > maint - 3500) return false
  FIL.piste.derniere[nomJ] = maint
  var level = p.level, pts = atheriaFilPassages(p, l), points = [], reste = FIL.piste.longueur
  var y = p.y
  for (var i = 1; i < pts.length && reste > 0; i++) {
    var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[2] - a[2], d = Math.sqrt(dx * dx + dz * dz)
    if (d < 0.01) continue
    for (var t = (i == 1 ? 1.6 : 0); t < d && reste > 0; t += FIL.piste.pas) {
      var x = a[0] + dx * t / d, z = a[2] + dz * t / d
      // un objet (tableau, panneau, coffre) est un bloc plein : pas de point dans son bloc, le sol le plus proche y est un toit
      if (!l[3] && l[6] != null && Math.abs(x - l[0] - 0.5) < 1 && Math.abs(z - l[1] - 0.5) < 1) { reste = 0; break }
      var yy = atheriaFilSolPiste(level, x, y, z)
      if (yy == null) { reste = 0; break }   // vide, eau profonde, falaise : la piste s'arrête là, la boussole prend le relais
      y = yy
      points.push([x, yy, z]); reste -= FIL.piste.pas
    }
  }
  if (!points.length) return false
  // le client la dessine lui-même (atheria_indice.js) : visible même avec les particules réglées au minimum
  FIL.piste.trace = points   // pour /test et le banc
  p.sendData('atheria_piste_points', { p: points.map(c => c[0].toFixed(2) + ',' + (c[1] + 0.12).toFixed(2) + ',' + c[2].toFixed(2)).join(';') })
  return true
}

NetworkEvents.dataReceived('atheria_piste', event => {
  var p = event.player
  try {
    if (p.isSpectator()) return
    var e = atheriaFilEtape(p)
    if (e && e.quete && atheriaFilLieu(p, e.hex)) atheriaFilPiste(p, e.hex, true)
  } catch (x) {
    console.error('[Atheria fil rouge] piste ' + p.username + ' : ' + x)
  }
})

// Étapes longues (revue du chapitre 1, 11/12) : une fois la consigne reçue du PNJ, le joueur part chercher ce qu'on lui
// a demandé, parfois une demi-heure. Lui redire « va voir Mzé, suis la piste » pendant qu'il mine serait faux : le
// rappel dit alors où il en est et où revenir, la piste et l'appel du PNJ se taisent.
// quête -> fonction(joueur) qui renvoie la ligne à afficher, ou null si l'étape se joue encore auprès du PNJ
// Étapes en plusieurs temps (revue du chapitre 1, 11/12) : « prends la caisse à l'entrepôt, puis porte-la à Kamel »,
// « trois archives à trois endroits ». Le lieu de l'étape était fixe : la caisse en main, le rappel et la piste
// ramenaient encore à l'entrepôt. Ici le lieu suit l'avancée du joueur.
// quête -> fonction(joueur) qui renvoie un lieu [x, z, nom, tag du PNJ, appel, consigne, y] ou null (lieu de FIL.etapes)
FIL.suites = {
  '14946FF15EA452ED': p => p.tags.contains('r_caisse_kamel')
    ? [2158, -2762, 'Kamel, entrée des galeries', 'dialogue.kamel_galeries', null, 'Tu as la caisse de médicaments. Porte-la à Kamel, à l\'entrée des galeries.'] : null,
  '268A32CB5BC72FD1': p => {
    if (typeof remisePossible !== 'function') return null
    var q = '268A32CB5BC72FD1'
    if (remisePossible(p, [null, q, '5A5CE122226DEC3E', null, []])) return null
    if (remisePossible(p, [null, q, '085A7CF28245273A', null, []])) {
      // une fois en bas : trois coffres bordent le quai, la lettre est dans le dernier (les deux autres ont autre chose)
      if (p.y < 61 && p.x > 2090 && p.x < 2152 && p.z > -2770 && p.z < -2740) {
        return [2105, -2752, 'Coffre au fond du quai', null, null, 'La lettre est dans le coffre tout au fond du quai, à gauche, à côté d\'une lanterne.', 54]
      }
      return [2153, -2755, 'Galeries, escalier à côté de Kamel', null, null, 'Deuxième archive : une lettre, au fond des galeries. Descends l\'escalier à côté de Kamel. Il fait noir : sors la lampe.', 66]
    }
    return [FIL.etapes['5C69C7C8BACB3868'][0], FIL.etapes['5C69C7C8BACB3868'][1], 'Eniy, camp des conteneurs', 'dialogue.eniy', null, 'Dernière archive : Eniy en vend une copie, 10 bons. Demande-lui.']
  }
}
// Revue du chapitre 1 (11/12) : le lieu de la sirène était posé à 6 blocs du mur est, au-dessus de l'eau du bassin, et la
// piste y menait tout droit depuis les quais : 50 blocs à la nage, puis un mur de 8 blocs sans prise. Le mur est se
// rejoint à pied par le chemin de ronde : échelle du rempart nord, côté mer (2470, -3140), rempart vers l'est jusqu'à l'angle,
// puis à droite. Le lieu suit donc le joueur : l'échelle, puis l'angle, puis le mur.
function filRempartEst(p, hex) {
  var base = FIL.etapes[hex], consigne = base[5]
  // la sirène est passée sans ce joueur : l'étape d'histoire se rattrape par « Les restes de la sirène »
  if (hex == '442B76F23894199F' && filSirene(p) == 'finie') consigne = 'La sirène est passée. Rattrapage : tiens 5 minutes de nuit sur le mur est, puis repousse 15 infectés.'
  if (p.y >= 68.5 && p.x >= 2619 && p.x <= 2630 && p.z > -3146 && p.z < -2960) return [base[0], base[1], base[2], null, null, consigne, base[6]]
  if (p.y >= 68.5 && p.z < -3136 && p.x > 2462 && p.x < 2619) {   // sur le rempart nord
    return [2623, -3142, 'Angle du rempart, côté mer', null, null, 'Suis le rempart jusqu\'à l\'angle, puis tourne à droite : le mur est longe le bassin du port.', 70]
  }
  return [2470, -3139, 'Échelle du rempart nord', null, null, 'Le mur est se rejoint par le haut des remparts. Monte par l\'échelle du rempart nord, côté mer.', 66]
}
// chapitre 4. Les plaques : la station la plus proche parmi celles dont le joueur n'a pas encore la plaque.
FIL.suites['3A9B2F03982A532A'] = p => {
  if (typeof CH4 === 'undefined') return null
  var bits = p.persistentData.getInt(CH4.plaques.cle), mieux = null, dm = 0
  CH4.plaques.stations.forEach((st, i) => {
    if (bits & (1 << i)) return
    var d = (p.x - st[0]) * (p.x - st[0]) + (p.z - st[2]) * (p.z - st[2])
    if (!mieux || d < dm) { mieux = st; dm = d }
  })
  if (!mieux) return null
  return [mieux[0], mieux[2], 'Plaque de ' + mieux[3], null, null, FIL.etapes['3A9B2F03982A532A'][5], mieux[1]]
}
// Hajar ne parle qu'à qui a la confiance du Foundi ou a réussi l'épreuve du souffle : sinon, d'abord le Nid
FIL.suites['285F52D5CAB0AF0B'] = p => (p.tags.contains('confiance_fundi') || p.tags.contains('q_ch4_souffle')) ? null
  : [2072, -2760, 'Le Nid, au bout du quai', null, null, 'Hajar ne te parlera qu\'après l\'épreuve du souffle : la décoction du Foundi (10 bons chez lui), puis 30 secondes dans le Nid, sans masque.', 55]
// chapitre 5. La traversée : qui a la montre de Kamel (ou 2 d'aura chez les Passeurs) a déjà son kwassa à la crique.
function filSansBadge(p) {
  return (!p.tags.contains('atheria_ouvert_somaco') && typeof pitieCompte === 'function' && pitieCompte(p, 'atheria:badge_somaco') < 1)
    ? 'Sans badge, le bâtiment Somaco reste fermé. Chaque allié prend le sien sur le squelette du parking, devant la grande halle.' : null
}
FIL.suites['260DEED43C02DC33'] = p => (p.tags.contains('rep_passeurs_2') || (typeof pitieCompte === 'function' && pitieCompte(p, 'atheria:montre_kamel') > 0))
  ? [3095, -112, 'Crique des contrebandiers', null, null, 'Tu as ce qu\'il faut pour le kwassa : les Passeurs de la crique des contrebandiers reconnaissent la montre de Kamel. Sinon, la barge se retape au quai de Grande-Terre et Ichame prête une pirogue au ponton du Sud.', 64] : null
// Kayssi est à deux endroits pendant l'acte IV : le guide montre la plus proche
FIL.suites['6BCD1A8EB604DCF6'] = p => {
  var a = FIL.etapes['6BCD1A8EB604DCF6'], da = (p.x - a[0]) * (p.x - a[0]) + (p.z - a[1]) * (p.z - a[1])
  var db = (p.x - 3258) * (p.x - 3258) + (p.z + 706) * (p.z + 706)
  return db < da ? [3258, -706, 'Brigadière Kayssi, quai de Petite-Terre', a[3], null, a[5], 66] : null
}
FIL.suites['442B76F23894199F'] = p => filRempartEst(p, '442B76F23894199F')
FIL.suites['1A91DBAE0D5C0377'] = p => filRempartEst(p, '1A91DBAE0D5C0377')

// où en est la sirène pour le serveur : 'avant', 'active' ou 'finie' (atheria_campagne.js)
function filSirene(p) {
  try {
    if (typeof atheriaEvt !== 'function') return 'avant'
    var e = atheriaEvt(p.server, 'sirene')
    return e.getBoolean('actif') ? 'active' : e.getBoolean('fini') ? 'finie' : 'avant'
  } catch (x) { return 'avant' }
}

// « mercredi 30 décembre, 21 h (heure de Paris) » : la date d'un événement du calendrier (heure d'hiver, UTC+1)
function filDateTexte(ms) {
  var d = new Date(ms + 3600000)
  var jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
  var mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
  return jours[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + mois[d.getUTCMonth()] + ', ' + d.getUTCHours() + ' h (heure de Paris)'
}

// lieu de l'étape : fixe (FIL.etapes, ou sa suite selon l'avancée) ou, pour une fouille, le coffre le plus proche pas
// encore ouvert (PR 90, atheriaFilFouille)
function atheriaFilLieu(p, hex) {
  var l = FIL.etapes[hex]
  if (!l) return typeof atheriaFilFouille === 'function' ? atheriaFilFouille(p, hex) : null
  try { if (p && FIL.suites[hex]) return FIL.suites[hex](p) || l } catch (e) { }
  return l
}

// 22/12 (rejeu d'un nouveau joueur) : chapitre 1 fini, le rappel disait « Objectif : Acte II : la route s'ouvre · maintiens
// Tab pour le revoir » toute la semaine. Un chapitre encore fermé dit sa date d'ouverture (calendrier des actes).
function filOuvreLe(n) {
  try { var c = ACTES.chapitres.filter(x => x.n == n)[0]; if (c && c.date > Date.now()) return 'ouvre le ' + filDateTexte(c.date) } catch (e) { }
  return 'n\'est pas encore ouvert'
}
FIL.enCours = {
  '5DEC794FEF4D5D59': p => p.tags.contains('acte_2') ? null
    : 'Le chapitre 2 ' + filOuvreLe(2) + '. D\'ici là : les contrats d\'Eniy, les annexes du livre de quêtes, et des munitions pour la route.',
  '5B0ECAC042DCC8D8': p => p.tags.contains('acte_3') ? null
    : 'Le chapitre 3 ' + filOuvreLe(3) + '. D\'ici là, prépare la suite : 2 morphines, des soins et des munitions.',
  // le chapitre 4 s'ouvre à sa date (atheria_actes_calendrier.js) : d'ici là, on peut seulement se préparer
  '5AFEC1D96C7E93F3': p => p.tags.contains('chapitre_4') ? null
    : 'Le chapitre 4 ' + filOuvreLe(4) + '. En attendant, prépare la descente : un masque à gaz, 6 filtres, une lampe, 16 fusées éclairantes ou torches, 16 cordes ou échelles.',
  // le chapitre 5 s'ouvre à sa date, avec l'acte IV
  '59990559384B94F7': p => p.tags.contains('acte_4') ? null
    : 'Le chapitre 5 ' + filOuvreLe(5) + '. En attendant, prépare la traversée : 3 bidons d\'essence, 10 rations, 2 trousses de soins et 8 filtres.',
  '5AB49E6829EAB379': p => {
    if (typeof ch5CampManque !== 'function') return null
    var m = ch5CampManque(p)
    return m.length < 3 ? 'Camp avancé : ' + (3 - m.length) + ' / 3.' + (m.length ? ' Il manque ' + m.join(' et ') + ', à moins de 200 blocs du campus.' : ' Il reste l\'archive 30, dans le coffre au sud du campus.') : null
  },
  // en alliance, le badge d'un allié valide l'étape pour tous, mais la porte ne s'ouvre qu'à celui qui en porte un
  '7EFAD255B29B4EBA': p => filSansBadge(p),
  '21D9455054C524BB': p => filSansBadge(p),
  '74D7FFD525B59A3E': p => p.tags.contains('cassettes_rendues') ? 'Tu as rendu les cassettes à Kayssi : la vraie voix ne partira pas de ton alliance. Cette étape est facultative.' : null,
  '3A9B2F03982A532A': p => {
    if (typeof plaquesPortees !== 'function') return null
    var n = plaquesPortees(p)
    return n > 0 ? 'Plaques de station : ' + n + ' / 3. Un seul infecté tué, et elles tombent toutes en poussière.' : null
  },
  '06C4167A8B705FE2': p => {
    if (!p.tags.contains('corvee_pioche') || p.tags.contains('l_mze') || typeof pitieCompte !== 'function') return null
    var a = Math.min(32, pitieCompte(p, 'minecraft:stone_bricks')), b = Math.min(16, pitieCompte(p, 'minecraft:iron_ingot'))
    return 'Corvée : ' + a + '/32 pierres taillées, ' + b + '/16 lingots de fer. Ensuite, retour chez Mzé Chébani, aux Ateliers.'
  },
  // le choix du chapitre 1 : le rappel ne pousse ni vers Kayssi ni vers Kamel, il redit les deux voies
  // la sirène n'a pas encore sonné : rien à faire au mur d'ici là, le rappel dit quand (au lieu d'y envoyer le joueur
  // six fois de suite) ; pendant l'alerte et après, l'étape se joue au mur (lieu et piste)
  '442B76F23894199F': p => {
    if (filSirene(p) != 'avant') return null
    var quand = 0
    try { quand = ACTES.evenements.sirene.date } catch (e) { }
    if (quand > Date.now()) return 'La sirène sonnera ' + filDateTexte(quand) + '. D\'ici là, avance les autres quêtes du livre.'
    return 'La sirène peut sonner d\'un soir à l\'autre : ce sera annoncé à l\'écran. D\'ici là, avance les autres quêtes du livre.'
  },
  '75904C602107C24C': p => FIL.choixCh1,
  '241F0E35768EBFE6': p => FIL.choixCh1
}
FIL.choixCh1 = 'Un seul choix possible : donne la clé des galeries à Kayssi, au QG, ou va prévenir Kamel, aux galeries.'
// étapes dont la consigne est dite une fois, dès que l'étape s'ouvre (pas de zoom : il y a deux lieux possibles)
FIL.choixPeage = 'Un seul choix pour passer le péage : payer 24 munitions à Bacar B., abattre Vinicius devant la barrière, ou contourner par la forêt.'
FIL.enCours['67F798064B271A21'] = p => FIL.choixPeage
FIL.enCours['1FA2D01AB6A2EDA6'] = p => FIL.choixPeage
FIL.enCours['66F4C56ED102C5EF'] = p => FIL.choixPeage
// seconde moitié du chapitre 2 (revue du 12/12)
FIL.enCours['64B1FD805D59CE63'] = p => 'Marque la tombe de Rayade : pose un panneau à la station radio. Un panneau se fabrique avec 6 planches et 1 bâton.'
FIL.enCours['6D2175E423E205B2'] = p => p.tags.contains('kamel_parti') ? null : (p.tags.contains('r_antifongique_kamel') ? 'Tu as un antifongique : retourne le donner à Kamel, au col.' : 'Kamel est encore au col. Un antifongique lui laisserait un peu de temps : fouille des coffres pour en trouver un.')
FIL.enCours['787E9EDF134DE7C1'] = p => {
  if (p.tags.contains('l_zaida')) return 'Tu as tout ce que le Refuge attend : livre-le à Zaida.'
  var faite = false
  try { faite = p.tags.contains('lune_de_sang_tenue') } catch (e) { }
  var manque = []
  try {
    if (typeof pitieCompte === 'function') {
      var a = Math.min(64, pitieCompte(p, 'minecraft:oak_log')), b = Math.min(32, pitieCompte(p, 'minecraft:iron_ingot')), c = Math.min(16, pitieCompte(p, 'minecraft:gunpowder'))
      if (a + b + c > 0 && a + b + c < 112) manque.push('Pour le Refuge : ' + a + '/64 rondins de chêne, ' + b + '/32 lingots de fer, ' + c + '/16 poudres à canon. Apporte tout à Zaida en une fois.')
    }
  } catch (e) { }
  if (manque.length) return manque[0]
  if (faite) return null
  var quand = 0
  try { quand = ACTES.evenements.lune_de_sang.date } catch (e) { }
  var e2 = null
  try { e2 = atheriaEvt(p.server, 'lune_de_sang') } catch (e) { }
  if (e2 && (e2.getBoolean('actif') || e2.getBoolean('fini'))) return null
  if (quand > Date.now()) return 'La lune de sang se lèvera sur Coconi ' + filDateTexte(quand) + '. D\'ici là, réunis 64 rondins de chêne, 32 lingots de fer et 16 poudres à canon pour Zaida.'
  return 'La lune de sang peut se lever d\'un soir à l\'autre : ce sera annoncé à l\'écran. D\'ici là, réunis 64 rondins de chêne, 32 lingots de fer et 16 poudres à canon pour Zaida.'
}
FIL.ditAuDebut = { '75904C602107C24C': 1, '241F0E35768EBFE6': 1, '442B76F23894199F': 1, '67F798064B271A21': 1 }

// ---------- chapitre final « CHM » (essai complet du 22/12) : le guide restait muet sur tout le chapitre ----------
// le final s'ouvre à sa date, avec l'acte V ; Mamoudzou est une zone rouge, d'où le masque et les filtres
FIL.enCours['4B7CD6BD8DBD12A9'] = p => p.tags.contains('acte_5') ? null
  : 'Le final ' + filOuvreLe(6) + '. En attendant, prépare la nuit du CHM : un masque à gaz et des filtres, des soins, des munitions, 64 planches de chêne, 16 lingots de fer et 16 barreaux de fer.'
// le choix du camp : le rappel ne pousse vers aucun camp (avant, l'objectif affiché était « Le remède maintenant » pour
// tout le monde), il dit ceux que l'aura du joueur lui ouvre
FIL.choixFinal = p => {
  var l = []
  if (p.tags.contains('camp_ok_remede')) l.push('le Remède (Goblini)')
  if (p.tags.contains('camp_ok_graine')) l.push('la Graine (Coconi, Enfants)')
  if (p.tags.contains('camp_ok_ordre')) l.push('l\'Ordre (PAF)')
  l.push('la Mer')
  return 'Choisis ton camp pour la nuit du CHM, dans le livre de quêtes. Un seul camp pour toute ton alliance, et pour de bon. Ouverts pour toi : ' + l.join(', ') + '.'
}
;['245F66FF2440AA69', '3F28E6DC0392B4E8', '31347BC822048BBB', '547954D5039113D5'].forEach(h => { FIL.enCours[h] = FIL.choixFinal })
FIL.ditAuDebut['245F66FF2440AA69'] = 1
FIL.etapes['08A6475AF12F1C4E'] = [2907, -1299, 'CHM de Mamoudzou, entrée principale', null, null, 'Apporte au CHM, en une seule fois : 64 planches de chêne, 16 lingots de fer et 16 barreaux de fer.', 67]
FIL.enCours['08A6475AF12F1C4E'] = p => {
  if (typeof pitieCompte !== 'function') return null
  var a = Math.min(64, pitieCompte(p, 'minecraft:oak_planks')), b = Math.min(16, pitieCompte(p, 'minecraft:iron_ingot')), c = Math.min(16, pitieCompte(p, 'minecraft:iron_bars'))
  return a + b + c >= 96 ? null : 'Pour le CHM : ' + a + '/64 planches de chêne, ' + b + '/16 lingots de fer, ' + c + '/16 barreaux de fer. Tout se remet d\'un coup, sur place.'
}
FIL.etapes['3116CC0BE2DA1218'] = [2907, -1299, 'CHM de Mamoudzou, entrée principale', null, null, 'La nuit du CHM sera annoncée à l\'écran. D\'ici là, garde de quoi tenir : masque, filtres, soins et munitions.', 67]
FIL.enCours['3116CC0BE2DA1218'] = p => FIL.etapes['3116CC0BE2DA1218'][5]
function atheriaFilEnCours(p, hex) {
  try { return FIL.enCours[hex] ? FIL.enCours[hex](p) : null } catch (e) { return null }
}

function atheriaFilRappel(p, e) {
  var enCours = atheriaFilEnCours(p, e.hex)
  if (enCours) {
    p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.note_block.bell player @s ~ ~ ~ 0.45 0.8')
    atheriaHudAction(p, 'atheria:carnet_survivant', enCours, 'ambre')
    return
  }
  var l = atheriaFilLieu(p, e.hex), texte = 'Objectif : ' + (e.titre || 'la suite de l\'histoire')
  if (l) {
    var d = atheriaFilDistance(p, l)
    // après les quêtes d'introduction, le rappel dit comment revoir la piste au lieu de la lancer
    texte += d > 12 ? ' · ' + l[2] + ', à ' + d + ' m. ' + (atheriaFilIntro(p) ? 'Suis la piste au sol.' : 'Maintiens Tab pour voir la piste au sol.') : ' · ' + l[2] + ', tu y es.'
    if (d > 12) atheriaFilPiste(p, e.hex)
  } else texte += ' · maintiens Tab pour le revoir.'
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.note_block.bell player @s ~ ~ ~ 0.45 0.8')
  atheriaHudAction(p, 'atheria:carnet_survivant', texte, 'ambre')
}

function atheriaFilAppel(p, e, now) {
  var l = atheriaFilLieu(p, e.hex)
  if (!l || !l[3] || !l[4]) return
  if (atheriaFilEnCours(p, e.hex) || (e.hex == '06C4167A8B705FE2' && p.tags.contains('corvee_pioche'))) return
  var s = FIL.etat[p.username]
  if (s.prochainAppel > now || ZOOM.Protection.protege(p)) return
  // revue du chapitre 1 (vrai jeu) : l'appel du PNJ suivant partait pendant la fiche de la quête finie
  if (!s.libre || (typeof atheriaFichesEnCours === 'function' && atheriaFichesEnCours(p))) return
  var lv = p.level, pnj = null, best = 1e9
  lv.getEntities(p, p.getBoundingBox().inflate(FIL.appelRayon)).forEach(x => {
    if (!x.tags.contains(l[3])) return
    var d = x.distanceTo(p)
    if (d < best) { best = d; pnj = x }
  })
  if (!pnj) return
  if (best < 5) { s.prochainAppel = now + 10 * 60000; return }  // il est venu : plus d'appel pour un moment
  s.prochainAppel = now + FIL.appelSec * 1000
  var nom = ''
  try { nom = String(pnj.getName().getString()) } catch (x) {}
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run atheria_emote @e[tag=' + l[3] + ',limit=1,sort=nearest] saluer')
  p.server.runCommandSilent('playsound minecraft:entity.villager.ambient neutral ' + p.username + ' ' + pnj.x + ' ' + (pnj.y + 1.6) + ' ' + pnj.z + ' 0.7 0.9')
  atheriaHudAction(p, 'minecraft:player_head', (nom ? nom + ' : ' : '') + '« ' + l[4] + ' »', 'ambre')
}

// Revue du prologue (11/12, troisième passage à pied derrière le chien) : le premier zoom n'était regardé que toutes
// les 20 s, donc il pouvait partir n'importe où entre 110 et 25 blocs de la cible ; vers Rayek il est parti à 35
// blocs, en même temps que la consigne du chien arrivé à la Porte. Le premier zoom d'une étape est maintenant regardé
// toutes les 2 s (un simple calcul de distance tant que la cible est hors de portée) : il part dès que le joueur
// entre dans les 110 blocs. Le reste (rappels, appels, piste) garde son rythme de 20 s.
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 13) return
  server.players.forEach(p => {
    try {
      var s = FIL.etat[p.username]
      if (!s || !s.hex || !FIL.etapes[s.hex]) return
      // Revue du chapitre 1 (11/12, vrai jeu) : après une téléportation ou une réapparition, le plan partait tout de
      // suite sur un décor que le jeu du joueur n'avait pas encore affiché (ciel vide). Un saut de plus de 40 blocs en
      // 2 s n'est pas de la marche : les plans attendent 12 s après.
      if (s.px != null && (p.x - s.px) * (p.x - s.px) + (p.z - s.pz) * (p.z - s.pz) > 1600) s.saute = Date.now()
      s.px = p.x; s.pz = p.z
      if (s.saute && Date.now() - s.saute < 12000) return
      if (p.persistentData.getInt('atheria_fil_zoom_' + s.hex) != 0) return
      if (!s.libre) {
        if (ZOOM.Protection.protege(p)) { s.x0 = p.x; s.z0 = p.z }
        else if ((p.x - s.x0) * (p.x - s.x0) + (p.z - s.z0) * (p.z - s.z0) >= 4) s.libre = true
        return
      }
      var d = atheriaFilDistance(p, atheriaFilLieu(p, s.hex))
      if (d < FIL.zoom.min || d > FIL.zoom.max + 5) return
      // « Maintenir Espace pour passer » : celui qui court en sautant tient déjà Espace, et le plan sautait aussitôt
      // (vu au troisième passage). Tant qu'il a sauté dans les 2 dernières secondes, le zoom attend.
      var sauts = 0
      try { sauts = p.getStats().get(FIL.Stats.CUSTOM.get(FIL.Stats.JUMP)) } catch (e2) { }
      if (s.sauts !== sauts) { s.sauts = sauts; return }
      if (!atheriaFilDispo(p)) return
      // l'étape gardée date du dernier contrôle (20 s au plus) : on la revérifie avant de lancer le plan
      var e = atheriaFilEtape(p)
      if (!e || !e.quete || e.hex + ':' + e.avance != s.cle) return
      if (atheriaFilZoom(p, e)) p.persistentData.putInt('atheria_fil_zoom_' + e.hex, 1)
    } catch (err) {
      console.warn('[Atheria fil rouge] zoom rapide ' + p.username + ' : ' + err)
    }
  })
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % FIL.periode != 211 % FIL.periode) return
  var now = Date.now()
  server.players.forEach(p => {
    try {
      if (p.isSpectator() || p.isCreative()) return
      var e = atheriaFilEtape(p)
      atheriaFilChapitre(p, e)
      if (!atheriaFilDispo(p)) return
      if (!e || !e.quete) return
      var s = FIL.etat[p.username]
      var cle = e.hex + ':' + e.avance
      if (!s || s.cle != cle) {
        // Revue du prologue (11/12) : le zoom du tableau d'échange partait pendant que la boutique d'Eniy était encore
        // ouverte (la quête venait de se valider), et se jouait derrière l'écran. Après un changement d'étape en cours
        // de jeu, le zoom attend que le joueur ait repris la main : il a fait deux pas depuis la fin du dialogue.
        FIL.etat[p.username] = s = { cle: cle, hex: e.hex, attente: 0, rappels: 0, prochainAppel: s ? s.prochainAppel : 0, seuil: FIL.premierSec,
          libre: !s, x0: p.x, z0: p.z, lieu: (s && s.hex == e.hex) ? s.lieu : null, px: s ? s.px : null, pz: s ? s.pz : null, saute: s ? s.saute : 0 }
      }
      if (!s.libre) {
        if (ZOOM.Protection.protege(p)) { s.x0 = p.x; s.z0 = p.z }
        else if ((p.x - s.x0) * (p.x - s.x0) + (p.z - s.z0) * (p.z - s.z0) >= 4) s.libre = true
      }
      // le lieu de l'étape vient de changer (la caisse est ramassée, une archive est trouvée) : la consigne suivante
      // s'affiche tout de suite, avec la piste, et le compte des rappels repart
      var lieuNom = (atheriaFilLieu(p, e.hex) || [0, 0, ''])[2]
      if (s.lieu != null && s.lieu != lieuNom && FIL.etapes[e.hex] && atheriaFilLieu(p, e.hex)) {
        var ls = atheriaFilLieu(p, e.hex)
        p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.note_block.bell player @s ~ ~ ~ 0.45 0.8')
        atheriaHudAction(p, 'atheria:carnet_survivant', ls[5] || ('Ensuite : ' + ls[2] + '.'), 'ambre')
        if (atheriaFilDistance(p, ls) > 12) atheriaFilPiste(p, e.hex)
        s.attente = 0; s.rappels = 0; s.seuil = FIL.premierSec
      }
      s.lieu = lieuNom
      // la sirène vient de passer sans ce joueur : le rattrapage est dit une fois (l'objectif du HUD, lui, ne change pas)
      if (e.hex == '442B76F23894199F' && s.libre && filSirene(p) == 'finie' && !p.persistentData.getBoolean('atheria_fil_dit_ratt_sirene')
        && !(typeof atheriaFichesEnCours === 'function' && atheriaFichesEnCours(p))) {
        p.persistentData.putBoolean('atheria_fil_dit_ratt_sirene', true)
        p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.note_block.bell player @s ~ ~ ~ 0.45 0.8')
        atheriaHudAction(p, 'atheria:carnet_survivant', 'La sirène est passée sans toi. Rattrapage : tiens 5 minutes de nuit sur le mur est, puis repousse 15 infectés.', 'ambre')
      }
      // le choix du chapitre 1 : les deux voies sont dites une fois, dès que la fiche de quête est passée (le premier
      // rappel ne vient qu'au bout de 5 minutes, et le HUD dit seulement « un choix t'attend »)
      if (FIL.ditAuDebut[e.hex] && s.libre && !p.persistentData.getBoolean('atheria_fil_dit_' + e.hex)
        && !(typeof atheriaFichesEnCours === 'function' && atheriaFichesEnCours(p))) {
        var dit = atheriaFilEnCours(p, e.hex)
        if (dit) {
          p.persistentData.putBoolean('atheria_fil_dit_' + e.hex, true)
          p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:block.note_block.bell player @s ~ ~ ~ 0.45 0.8')
          atheriaHudAction(p, 'atheria:carnet_survivant', dit, 'ambre')
        }
      }
      // zoom de repérage : une fois par étape (gardé dans les données du joueur), et une fois de plus au 1er rappel
      var dz = p.persistentData.getInt('atheria_fil_zoom_' + e.hex)
      var pose = !(s.saute && now - s.saute < 12000) && !(s.px != null && (p.x - s.px) * (p.x - s.px) + (p.z - s.pz) * (p.z - s.pz) > 1600)
      if (dz == 0 && s.libre && pose && FIL.etapes[e.hex] && !(typeof atheriaFichesEnCours === 'function' && atheriaFichesEnCours(p)) && atheriaFilZoom(p, e)) p.persistentData.putInt('atheria_fil_zoom_' + e.hex, 1)
      s.attente += FIL.periode / 20
      if (s.attente >= s.seuil && s.rappels < FIL.maxRappels) {
        s.rappels++
        s.seuil = s.attente + FIL.ensuiteSec
        // le zoom d'abord, la ligne de rappel juste après (le HUD est caché pendant la cinématique)
        if (s.rappels == 1 && dz == 1 && pose && atheriaFilZoom(p, e)) {
          p.persistentData.putInt('atheria_fil_zoom_' + e.hex, 2)
          var nom = String(p.username), ee = e
          server.scheduleInTicks(Math.ceil((FIL.zoom.glisse + FIL.zoom.arret) * 20) + 15, () => {
            var q = server.getPlayerList().getPlayerByName(nom)
            if (q) atheriaFilRappel(q, ee)
          })
        } else atheriaFilRappel(p, e)
      }
      atheriaFilAppel(p, e, now)
      // 7/12 (Mika : « un joueur qui lit peu ou pas du tout ») : la piste au sol repart toute seule toutes les 40 s
      // vers l'étape, sans Tab à tenir. 18/12 (Mika) : seulement pendant les quêtes d'introduction (avant : pendant la
      // première heure de jeu, quelle que soit la quête) ; ensuite, seulement sur Tab. Et seulement à moins de 200
      // blocs de l'étape : un joueur parti faire autre chose plus loin n'est pas relancé toutes les 40 s.
      if (atheriaFilIntro(p)) {
        var lp = atheriaFilLieu(p, e.hex)
        s.piste = (s.piste || 0) + 1
        // une fouille : la piste vers le coffre le plus proche, même à moins de 12 m (il est souvent à deux pas)
        var dp = lp ? atheriaFilDistance(p, lp) : 0
        if (lp && s.piste % 2 == 0 && dp > (FIL.etapes[e.hex] ? 12 : 4) && dp <= 200 && !atheriaFilEnCours(p, e.hex)) atheriaFilPiste(p, e.hex)
      }
    } catch (x) {
      console.error('[Atheria fil rouge] ' + p.username + ' : ' + x)
    }
  })
})

PlayerEvents.loggedOut(event => { delete FIL.etat[event.player.username]; delete FIL.piste.derniere[event.player.username]; delete FIL.ciblesEnvoyees[String(event.player.username)] })

// HUD 1.1.16 (revue du chapitre 1, 11/12) : le repère de la boussole, de la carte et du paysage vient d'un fichier
// du HUD qui ne connaît qu'un lieu par quête. La caisse de médicaments en main, il montrait encore l'entrepôt ; la
// première archive trouvée, encore le bureau de Pax : l'écran disait « va aux galeries » et la boussole le contraire.
// Le serveur envoie donc au HUD le lieu du moment (message « cible ») dès qu'il change, pour toutes les quêtes de
// FIL.suites, que le fil rouge soit encore actif ou non (il se tait après 6 h de jeu, pas la boussole).
// Un HUD plus ancien ignore ce message.
FIL.ciblesEnvoyees = {}
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 23) return
  if (!FIL.SQF || !FIL.SQF.INSTANCE || typeof remisesJ !== 'function' || typeof atheriaHud !== 'function') return
  var f = FIL.SQF.INSTANCE, P = remisesJ().P
  server.players.forEach(p => {
    try {
      var td = f['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p)
      if (!td) return
      var n = String(p.username), env = FIL.ciblesEnvoyees[n] || (FIL.ciblesEnvoyees[n] = {})
      Object.keys(FIL.suites).forEach(hex => {
        var cle = ''
        var q = f.getQuest(P.parseCodeString(hex))
        if (q && !td.isCompleted(q) && td.canStartTasks(q)) {
          var l = FIL.suites[hex](p)
          if (l) cle = l[0] + '|' + l[1] + '|' + l[2]
        }
        if ((env[hex] || '') == cle) return
        env[hex] = cle
        var m = cle.split('|')
        atheriaHud(p, cle ? { t: 'cible', q: hex, x: Number(m[0]), z: Number(m[1]), nom: m[2] } : { t: 'cible', q: hex, x: 0, z: 0, nom: '' })
      })
    } catch (e) {
      console.warn('[Atheria fil rouge] cible du HUD ' + p.username + ' : ' + e)
    }
  })
})

// /objectif : le joueur redemande où aller (même ligne que le rappel)
ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('objectif').executes(ctx => {
    var p = ctx.source.player
    if (!p) return 0
    var e = atheriaFilEtape(p)
    if (!e || !e.quete) { atheriaHudAction(p, 'atheria:carnet_survivant', 'Rien en cours dans l\'histoire : ouvre le livre de quêtes.', 'ambre'); return 1 }
    atheriaFilRappel(p, e)
    return 1
  }))
  // staff et tournages (kit 60 i/s du PC) : /atheria_fil_zoom <joueur> <quête> rejoue le zoom de repérage d'une étape
  var A = event.arguments
  event.register(event.commands.literal('atheria_fil_zoom').requires(s => s.hasPermission(2))
    .then(event.commands.argument('joueur', A.PLAYER.create(event))
      .then(event.commands.argument('quete', A.WORD.create(event)).executes(ctx => {
        var p = A.PLAYER.getResult(ctx, 'joueur'), hex = String(A.WORD.getResult(ctx, 'quete')).toUpperCase()
        var ok = !!FIL.etapes[hex] && atheriaFilZoom(p, { hex: hex, quete: hex, avance: 0, force: true })
        console.info('[Atheria fil rouge] zoom ' + hex + ' pour ' + p.username + ' : ' + (ok ? 'parti' : 'refusé'))
        return ok ? 1 : 0
      }))))
})

// une lueur restée d'un arrêt du serveur pendant un zoom : retirée au démarrage
ServerEvents.loaded(event => { event.server.runCommandSilent('kill @e[type=minecraft:block_display,tag=fil_lueur]') })
