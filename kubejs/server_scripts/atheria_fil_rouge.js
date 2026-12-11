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
//  - jamais pendant une cinématique, l'arrivée protégée ou la vidéo, ni après 6 heures de jeu (le joueur connaît l'île).
var FIL = {
  periode: 400,          // contrôle toutes les 20 s
  premierSec: 300,
  ensuiteSec: 420,
  maxRappels: 6,
  appelRayon: 32,
  appelSec: 60,
  maxJeuTicks: 6 * 3600 * 20,
  groupe: '655C988475622574',
  // étapes de l'histoire que l'on sait situer : lieu, PNJ (tag dialogue.*), sa phrase d'appel, et la consigne du zoom
  // (une ligne au centre bas de l'écran, même police et même bandeau que « Un chien t'attend devant la porte. Suis-le. »)
  etapes: {
    '1B0324F1DEFCFC25': [2480, -2954, 'Brigadier Rayek, Porte RN1', 'dialogue.brigadier_rayek', 'Toi, là ! Le contrôle, c\'est ici. Approche.', 'Le Brigadier Rayek t\'attend au contrôle de la Porte RN1.'],
    '0B4512FBF20C6FD8': [2360, -3012, 'Docteure Saouda, infirmerie', 'dialogue.docteure_saouda', 'C\'est toi, le nouveau ? Viens, que je t\'examine.', 'La Docteure Saouda doit t\'examiner à l\'infirmerie.'],
    '731C1C8D4812CD82': [2367, -3087, 'Mzé Chébani, les Ateliers', 'dialogue.chef_atelier', 'Karibou ! Viens voir les Ateliers, c\'est ouvert à tout le monde.', 'Mzé Chébani t\'ouvre les Ateliers. Va le voir.'],
    '5C69C7C8BACB3868': [2526, -3114, 'Eniy, camp des conteneurs', 'dialogue.eniy', 'Hé, client ! Approche, j\'ai des affaires pour toi.', 'Eniy fait ses affaires au camp des conteneurs. Va le voir.'],
    // 7/12 : le tableau est à 21 blocs du stand d'Eniy (pas « à côté ») : le plan montre le tableau seul, de face
    '3DC562D7135D9519': [2504, -3118, 'Tableau d\'échange, marché gris', null, null, 'Le tableau d\'échange du marché gris, sous l\'auvent du conteneur orange : on y troque entre survivants.', 65.6],
    '157159353B183695': [2543, -3064, 'Panneau des exécutions, quai', null, null, 'Va lire le panneau des exécutions, sur le quai.', 67.5],
    '48311CE445AC1AFC': [2530, -2020, 'Majicavo, maisons de la patrouille', null, null, 'La patrouille n\'est pas rentrée de Majicavo.', 67.6],
    '452E341A6D89534B': [2158, -2762, 'Kamel, entrée des galeries', 'dialogue.kamel_galeries', 'Psst. Par ici. Pas trop fort.', 'Kamel t\'attend à l\'entrée des galeries. Discrètement.'],
    // la caisse d'abord (entrepôt de la PAF, au port), puis Kamel la reçoit en main propre (atheria_remises_pnj.js)
    '14946FF15EA452ED': [2465, -3069, 'Entrepôt de la PAF, port', null, null, 'La caisse de médicaments est dans l\'entrepôt de la PAF, au port. Ensuite, porte-la à Kamel.', 66.6],
    '39FBED3BC64098C7': [2360, -3054, 'Brigadière Kayssi, QG de Longoni', 'dialogue.brigadiere_kayssi', 'Toi. Entre, j\'ai à te parler.', 'La Brigadière Kayssi veut te voir au QG.'],
    // audit des chapitres 1 et 2 (Mika 6/12 : « après Rayek on voit Eniy et c'est tout ») : toutes les étapes situées
    '2ED5CAB404CB326D': [2530, -2020, 'Maisons de Majicavo', null, null, 'Dossier CAF : fouille les maisons. Photo, justificatif et RIB finissent toujours par tomber.', 67.6],
    '06C4167A8B705FE2': [2618, -3055, 'Chantier du mur est', null, null, 'Corvée : 32 pierres taillées et 16 lingots de fer pour le mur est. Remis dès que tu les as sur toi.', 69],
    '268A32CB5BC72FD1': [2375, -3058, 'Bureau de Pax, QG de Longoni', null, null, 'Trois archives : le registre au bureau de Pax, une lettre dans les galeries, une copie chez Eniy.', 68.6],
    '75904C602107C24C': [2360, -3054, 'Brigadière Kayssi, QG de Longoni', 'dialogue.brigadiere_kayssi', null, 'Si tu choisis la PAF, la clé des galeries va à Kayssi.'],
    '241F0E35768EBFE6': [2158, -2762, 'Kamel, entrée des galeries', 'dialogue.kamel_galeries', null, 'Si tu choisis les Passeurs, va prévenir Kamel aux galeries.'],
    '442B76F23894199F': [2618, -3055, 'Mur est de Longoni', null, null, 'Un soir, la sirène sonnera. Ce soir-là, sois au mur est de Longoni.', 69],
    '1A91DBAE0D5C0377': [2618, -3055, 'Mur est de Longoni', null, null, 'Tiens une nuit au mur est de Longoni, puis repousse les infectés qui traînent.', 69],
    '5EE4AF7A9B368826': [2363, -3060, 'Kamel, cellule du QG', 'dialogue.kamel_cellule', 'Hé. Par ici. Sors-moi de là.', 'Kamel est en cellule au QG de Pax. Il te faut une clé.'],
    '141EFC1DB5DCC20B': [1896, 82, 'Kamel, sous le pont de Dembeni', 'dialogue.kamel_pont', 'T\'es venu. Descends, on parle.', 'Kamel se cache sous le pont de la RN1, à Dembeni.'],
    '7C42030B69105FC6': [2770, -575, 'Station Total de la RN1', null, null, 'Deux bidons d\'essence : la station Total de la RN1 en garde toujours.'],
    '5A1F31911D79EF4B': [1617, -41, 'Péage de Bacar B.', 'dialogue.bacar_b', 'Halte. Ici, on paie ou on fait demi-tour.', 'Le péage de Bacar B. bloque la RN1.'],
    '3E45848D24FB189D': [1047, -65, 'Kamel, feu de camp des ruines', 'dialogue.kamel_feu', 'Viens t\'asseoir. Le feu tient encore.', 'Kamel a allumé un feu dans les ruines. Rejoins-le.'],
    '6F26794CE1DF2F33': [-1049, 1206, 'Station radio, route du Bénara', null, null, 'La station radio de la route du Bénara. Rayade y est passé.', 116.6],
    '64B1FD805D59CE63': [-1049, 1206, 'Tombe de Rayade, station radio', null, null, 'Pose une stèle ou un panneau sur la tombe de Rayade.', 116.6],
    '7D1746460F94FFA8': [-936, 1248, 'Kamel, col après la station radio', 'dialogue.kamel_morsure', null, 'Kamel est tombé au col, près du taxi jaune. Va le voir.'],
    '6D2175E423E205B2': [-936, 1248, 'Kamel, col après la station radio', 'dialogue.kamel_morsure', null, 'Un antifongique pour Kamel. Ça lui laisse un peu de temps.'],
    '2909F01C0F07507F': [-1026, -830, 'Zaida, le Refuge de Coconi', 'dialogue.zaida', 'Toi, t\'es pas d\'ici. Entre, vite.', 'Zaida tient le Refuge de Coconi, derrière le barrage.'],
    '5A8B4FD3F0FF2C27': [-950, -990, 'Iwania, Coconi', 'dialogue.iwania', null, 'Iwania, à Coconi. La photo du taxi est pour elle.'],
    '0721B568A986E09C': [-808, -932, 'Angellow, Coconi', 'dialogue.angellow', null, 'Angellow traîne au petit camp à l\'est de Coconi.'],
    '787E9EDF134DE7C1': [-1010, -860, 'Le Refuge de Coconi', 'dialogue.zaida', null, 'Le Refuge se prépare à la lune de sang : rondins, fer et poudre.'],
    '28153527678D4A6C': [-1010, -860, 'Le Refuge de Coconi', null, null, 'Tiens une nuit au Refuge de Coconi, puis repousse les infectés.', 73.6]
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
function atheriaFilEtape(p) {
  if (!FIL.SQF || !FIL.SQF.INSTANCE) return null
  var f = FIL.SQF.INSTANCE, td = f['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p)
  if (!td) return null
  var avance = 0, connue = null, premiere = null
  f.getAllChapters().forEach(ch => {
    try { if (atheriaFilHex(ch.getGroup()) != FIL.groupe) return } catch (e) { return }
    ch.getQuests().forEach(q => {
      q.getTasksAsList().forEach(t => { if (td.isCompleted(t)) avance++ })
      if (td.isCompleted(q) || !td.canStartTasks(q)) return
      var hex = atheriaFilHex(q)
      if (!premiere) premiere = { quete: q, hex: hex }
      if (!connue && FIL.etapes[hex]) connue = { quete: q, hex: hex }
    })
  })
  var e = connue || premiere
  if (!e) return { quete: null, hex: '', titre: '', avance: avance }
  var titre = ''
  try { titre = String(e.quete.getTitle().getString()).replace(/§./g, '') } catch (x) {}
  e.titre = titre
  e.avance = avance
  return e
}

function atheriaFilDispo(p) {
  if (p.isSpectator() || p.isCreative()) return false
  if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return false
  if (typeof atheriaDidaPret === 'function' && !atheriaDidaPret(p)) return false
  try { if (p.getStats().getValue(FIL.Stats.CUSTOM.get(FIL.Stats.PLAY_TIME)) > FIL.maxJeuTicks) return false } catch (e) {}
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
  var l = FIL.etapes[e.hex]
  if (!l || typeof ZOOM !== 'object' || typeof lcChemin !== 'function') return false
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
  p.sendData('atheria_indice', { texte: l[5] || l[2], delai: r.duree + 0.6, duree: 6.5 })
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
// posée sur le terrain. Elle part : à la fin du zoom de repérage, à chaque rappel, et quand le joueur maintient Tab
// (l'objectif du HUD s'affiche déjà sur Tab ; la piste s'y ajoute, au plus toutes les 3,5 s).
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
    var ty = lcSol(p.level, l[0], l[1])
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

function atheriaFilPiste(p, hex) {
  var l = FIL.etapes[hex]
  if (!l || p.isPassenger() || (typeof ZOOM === 'object' && ZOOM.Protection.protege(p))) return false
  if (atheriaFilDistance(p, l) < 6) return false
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
    if (e && e.quete && FIL.etapes[e.hex]) atheriaFilPiste(p, e.hex)
  } catch (x) {
    console.error('[Atheria fil rouge] piste ' + p.username + ' : ' + x)
  }
})

function atheriaFilRappel(p, e) {
  var l = FIL.etapes[e.hex], texte = 'Objectif : ' + (e.titre || 'la suite de l\'histoire')
  if (l) {
    var d = atheriaFilDistance(p, l)
    texte += d > 12 ? ' · ' + l[2] + ', à ' + d + ' m. Suis la piste au sol.' : ' · ' + l[2] + ', tu y es.'
    if (d > 12) atheriaFilPiste(p, e.hex)
  } else texte += ' · maintiens Tab pour le revoir.'
  p.server.runCommandSilent('playsound minecraft:block.note_block.bell player ' + p.username + ' ~ ~ ~ 0.45 0.8')
  atheriaHudAction(p, 'atheria:carnet_survivant', texte, 'ambre')
}

function atheriaFilAppel(p, e, now) {
  var l = FIL.etapes[e.hex]
  if (!l || !l[3] || !l[4]) return
  var s = FIL.etat[p.username]
  if (s.prochainAppel > now || ZOOM.Protection.protege(p)) return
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
      if (p.persistentData.getInt('atheria_fil_zoom_' + s.hex) != 0) return
      if (!s.libre) {
        if (ZOOM.Protection.protege(p)) { s.x0 = p.x; s.z0 = p.z }
        else if ((p.x - s.x0) * (p.x - s.x0) + (p.z - s.z0) * (p.z - s.z0) >= 4) s.libre = true
        return
      }
      var d = atheriaFilDistance(p, FIL.etapes[s.hex])
      if (d < FIL.zoom.min || d > FIL.zoom.max + 5) return
      // « Maintenir Espace pour passer » : celui qui court en sautant tient déjà Espace, et le plan sautait aussitôt
      // (vu au troisième passage). Tant qu'il a sauté dans les 2 dernières secondes, le zoom attend.
      var sauts = 0
      try { sauts = p.getStats().getValue(FIL.Stats.CUSTOM.get(FIL.Stats.JUMP)) } catch (e2) { }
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
      if (!atheriaFilDispo(p)) return
      var e = atheriaFilEtape(p)
      if (!e || !e.quete) return
      var s = FIL.etat[p.username]
      var cle = e.hex + ':' + e.avance
      if (!s || s.cle != cle) {
        // Revue du prologue (11/12) : le zoom du tableau d'échange partait pendant que la boutique d'Eniy était encore
        // ouverte (la quête venait de se valider), et se jouait derrière l'écran. Après un changement d'étape en cours
        // de jeu, le zoom attend que le joueur ait repris la main : il a fait deux pas depuis la fin du dialogue.
        FIL.etat[p.username] = s = { cle: cle, hex: e.hex, attente: 0, rappels: 0, prochainAppel: s ? s.prochainAppel : 0, seuil: FIL.premierSec,
          libre: !s, x0: p.x, z0: p.z }
      }
      if (!s.libre) {
        if (ZOOM.Protection.protege(p)) { s.x0 = p.x; s.z0 = p.z }
        else if ((p.x - s.x0) * (p.x - s.x0) + (p.z - s.z0) * (p.z - s.z0) >= 4) s.libre = true
      }
      // zoom de repérage : une fois par étape (gardé dans les données du joueur), et une fois de plus au 1er rappel
      var dz = p.persistentData.getInt('atheria_fil_zoom_' + e.hex)
      if (dz == 0 && s.libre && FIL.etapes[e.hex] && atheriaFilZoom(p, e)) p.persistentData.putInt('atheria_fil_zoom_' + e.hex, 1)
      s.attente += FIL.periode / 20
      if (s.attente >= s.seuil && s.rappels < FIL.maxRappels) {
        s.rappels++
        s.seuil = s.attente + FIL.ensuiteSec
        // le zoom d'abord, la ligne de rappel juste après (le HUD est caché pendant la cinématique)
        if (s.rappels == 1 && dz == 1 && atheriaFilZoom(p, e)) {
          p.persistentData.putInt('atheria_fil_zoom_' + e.hex, 2)
          var nom = String(p.username), ee = e
          server.scheduleInTicks(Math.ceil((FIL.zoom.glisse + FIL.zoom.arret) * 20) + 15, () => {
            var q = server.getPlayerList().getPlayerByName(nom)
            if (q) atheriaFilRappel(q, ee)
          })
        } else atheriaFilRappel(p, e)
      }
      atheriaFilAppel(p, e, now)
      // 7/12 (Mika : « un joueur qui lit peu ou pas du tout ») : pendant sa première heure, la piste au sol repart
      // toute seule toutes les 40 s vers l'étape, sans Tab à tenir ; ensuite seulement sur Tab, au zoom et aux rappels
      if (FIL.etapes[e.hex] && typeof atheriaProgDebutant === 'function' && atheriaProgDebutant(p)) {
        s.piste = (s.piste || 0) + 1
        if (s.piste % 2 == 0 && atheriaFilDistance(p, FIL.etapes[e.hex]) > 12) atheriaFilPiste(p, e.hex)
      }
    } catch (x) {
      console.error('[Atheria fil rouge] ' + p.username + ' : ' + x)
    }
  })
})

PlayerEvents.loggedOut(event => { delete FIL.etat[event.player.username]; delete FIL.piste.derniere[event.player.username] })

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
        var ok = !!FIL.etapes[hex] && atheriaFilZoom(p, { hex: hex, quete: hex, avance: 0 })
        console.info('[Atheria fil rouge] zoom ' + hex + ' pour ' + p.username + ' : ' + (ok ? 'parti' : 'refusé'))
        return ok ? 1 : 0
      }))))
})

// une lueur restée d'un arrêt du serveur pendant un zoom : retirée au démarrage
ServerEvents.loaded(event => { event.server.runCommandSilent('kill @e[type=minecraft:block_display,tag=fil_lueur]') })
