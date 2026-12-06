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
    '3DC562D7135D9519': [2504, -3118, 'Tableau d\'échange, marché gris', null, null, 'Le tableau d\'échange : ici, les survivants troquent entre eux.'],
    '157159353B183695': [2556, -3067, 'Panneau des exécutions, quai', null, null, 'Va lire le panneau des exécutions, sur le quai.'],
    '48311CE445AC1AFC': [2316, -2060, 'Majicavo', null, null, 'La patrouille n\'est pas rentrée de Majicavo.'],
    '452E341A6D89534B': [2158, -2762, 'Kamel, entrée des galeries', 'dialogue.kamel_galeries', 'Psst. Par ici. Pas trop fort.', 'Kamel t\'attend à l\'entrée des galeries. Discrètement.'],
    '14946FF15EA452ED': [2158, -2762, 'Kamel, entrée des galeries', 'dialogue.kamel_galeries', null, 'Kamel t\'attend à l\'entrée des galeries.'],
    '39FBED3BC64098C7': [2360, -3054, 'Brigadière Kayssi, QG de Longoni', 'dialogue.brigadiere_kayssi', 'Toi. Entre, j\'ai à te parler.', 'La Brigadière Kayssi veut te voir au QG.'],
    // audit des chapitres 1 et 2 (Mika 6/12 : « après Rayek on voit Eniy et c'est tout ») : toutes les étapes situées
    '2ED5CAB404CB326D': [2530, -2020, 'Maisons de Majicavo', null, null, 'Dossier CAF : fouille les maisons. Photo, justificatif et RIB finissent toujours par tomber.'],
    '06C4167A8B705FE2': [2618, -3055, 'Chantier du mur est', null, null, 'Corvée : 32 pierres taillées et 16 lingots de fer pour le mur est. Remis dès que tu les as sur toi.'],
    '268A32CB5BC72FD1': [2375, -3058, 'Bureau de Pax, QG de Longoni', null, null, 'Trois archives : le registre au bureau de Pax, une lettre dans les galeries, une copie chez Eniy.'],
    '75904C602107C24C': [2360, -3054, 'Brigadière Kayssi, QG de Longoni', 'dialogue.brigadiere_kayssi', null, 'Si tu choisis la PAF, la clé des galeries va à Kayssi.'],
    '241F0E35768EBFE6': [2158, -2762, 'Kamel, entrée des galeries', 'dialogue.kamel_galeries', null, 'Si tu choisis les Passeurs, va prévenir Kamel aux galeries.'],
    '442B76F23894199F': [2618, -3055, 'Mur est de Longoni', null, null, 'Un soir, la sirène sonnera. Ce soir-là, sois au mur est de Longoni.'],
    '1A91DBAE0D5C0377': [2618, -3055, 'Mur est de Longoni', null, null, 'Tiens une nuit au mur est de Longoni, puis repousse les infectés qui traînent.'],
    '5EE4AF7A9B368826': [2362, -3060, 'Kamel, cellule du QG', 'dialogue.kamel_cellule', 'Hé. Par ici. Sors-moi de là.', 'Kamel est en cellule au QG de Pax. Il te faut une clé.'],
    '141EFC1DB5DCC20B': [1896, 82, 'Kamel, sous le pont de Dembeni', 'dialogue.kamel_pont', 'T\'es venu. Descends, on parle.', 'Kamel se cache sous le pont de la RN1, à Dembeni.'],
    '7C42030B69105FC6': [2770, -575, 'Station Total de la RN1', null, null, 'Deux bidons d\'essence : la station Total de la RN1 en garde toujours.'],
    '5A1F31911D79EF4B': [1617, -41, 'Péage de Bacar B.', 'dialogue.bacar_b', 'Halte. Ici, on paie ou on fait demi-tour.', 'Le péage de Bacar B. bloque la RN1.'],
    '3E45848D24FB189D': [1047, -65, 'Kamel, feu de camp des ruines', 'dialogue.kamel_feu', 'Viens t\'asseoir. Le feu tient encore.', 'Kamel a allumé un feu dans les ruines. Rejoins-le.'],
    '6F26794CE1DF2F33': [-1049, 1206, 'Station radio, route du Bénara', null, null, 'La station radio de la route du Bénara. Rayade y est passé.'],
    '64B1FD805D59CE63': [-1049, 1206, 'Tombe de Rayade, station radio', null, null, 'Pose une stèle ou un panneau sur la tombe de Rayade.'],
    '7D1746460F94FFA8': [-936, 1248, 'Kamel, col après la station radio', 'dialogue.kamel_morsure', null, 'Kamel est tombé au col, près du taxi jaune. Va le voir.'],
    '6D2175E423E205B2': [-936, 1248, 'Kamel, col après la station radio', 'dialogue.kamel_morsure', null, 'Un antifongique pour Kamel. Ça lui laisse un peu de temps.'],
    '2909F01C0F07507F': [-1026, -830, 'Zaida, le Refuge de Coconi', 'dialogue.zaida', 'Toi, t\'es pas d\'ici. Entre, vite.', 'Zaida tient le Refuge de Coconi, derrière le barrage.'],
    '5A8B4FD3F0FF2C27': [-950, -990, 'Iwania, Coconi', 'dialogue.iwania', null, 'Iwania, à Coconi. La photo du taxi est pour elle.'],
    '0721B568A986E09C': [-808, -932, 'Angellow, Coconi', 'dialogue.angellow', null, 'Angellow traîne au petit camp à l\'est de Coconi.'],
    '787E9EDF134DE7C1': [-1010, -860, 'Le Refuge de Coconi', 'dialogue.zaida', null, 'Le Refuge se prépare à la lune de sang : rondins, fer et poudre.'],
    '28153527678D4A6C': [-1010, -860, 'Le Refuge de Coconi', null, null, 'Tiens une nuit au Refuge de Coconi, puis repousse les infectés.']
  },
  zoom: { min: 12, max: 110, glisse: 2.6, arret: 1.4, recul: 4.5 },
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
  if (pnj) {
    // on arrive face à lui, pas dans son dos : direction de son regard, tirée vers le joueur
    var yaw = 0
    try { yaw = Number(pnj.getYRot()) } catch (e) { try { yaw = Number(pnj.yaw) } catch (e2) {} }
    var a = yaw * Math.PI / 180
    return [pnj.x, pnj.y + 1.6, pnj.z, -Math.sin(a), Math.cos(a)]
  }
  return [l[0] + 0.5, lcSol(p.level, l[0], l[1]) + 1.6, l[1] + 0.5]
}

function atheriaFilScenario(p, l) {
  var level = p.level, P = [p.x, p.y, p.z], C = atheriaFilCible(p, l)
  var rel = v => [lcR(v[0] - P[0]), lcR(v[1] - P[1]), lcR(v[2] - P[2])]
  var dx = C[0] - P[0], dz = C[2] - P[2], dh = Math.sqrt(dx * dx + dz * dz)
  if (dh < FIL.zoom.min || dh > FIL.zoom.max) return null
  var ux = dx / dh, uz = dz / dh
  // direction d'arrivée (du lieu vers la caméra) : vers le joueur, ou devant le PNJ en penchant côté joueur
  var ax = -ux, az = -uz
  if (C.length > 3) { ax = C[3] - ux * 0.6; az = C[4] - uz * 0.6; var al = Math.sqrt(ax * ax + az * az) || 1; ax /= al; az /= al }
  // départ : au-dessus de l'épaule, un peu derrière ; arrivée : à quelques blocs du lieu, côté joueur ; on monte par
  // paliers (0, 4, 8, 14 blocs) jusqu'à trouver un trajet tout dans l'air (par-dessus les toits si besoin)
  var hausses = [0, 4, 8, 14]
  for (var i = 0; i < hausses.length; i++) {
    var h = hausses[i]
    var S = [P[0] - ux * 1.2, P[1] + 2.1, P[2] - uz * 1.2]
    var E = [C[0] + ax * FIL.zoom.recul, C[1] + 0.6 + h * 0.6, C[2] + az * FIL.zoom.recul]
    var M = [(S[0] + E[0]) / 2, Math.max(S[1], E[1]) + h, (S[2] + E[2]) / 2]
    if (!lcChemin(level, [S, M, E])) continue
    if (!lcTrajet(level, E, [C[0] + ax * 0.8, C[1], C[2] + az * 0.8])) continue
    var regard = rel(C), total = FIL.zoom.glisse + FIL.zoom.arret
    return {
      duree: total,
      s: {
        _aide: 'Zoom de repérage du fil rouge (kubejs/server_scripts/atheria_fil_rouge.js) pour ' + p.username,
        passable: 'toujours', origine: 'joueur', attente: 0, entree: 0.5, bandes: true, debut_noir: false, eviter_sol: false, montrer_joueur: true,
        plans: [
          { duree: FIL.zoom.glisse, doux: true, regard: regard, points: [{ pos: rel(S) }, { pos: rel(M) }, { pos: rel(E) }] },
          { duree: FIL.zoom.arret, doux: true, regard: regard, points: [{ pos: rel(E) }, { pos: rel(lcAdd(E, [-ax, 0, -az], 0.6)) }] }
        ],
        evenements: [{ t: lcR(total - 0.45), fondu: 'fermeture', duree: 0.45 }]
      }
    }
  }
  return null
}

// lance le zoom de repérage ; renvoie true s'il est parti
function atheriaFilZoom(p, e) {
  var l = FIL.etapes[e.hex]
  if (!l || typeof ZOOM !== 'object' || typeof lcChemin !== 'function') return false
  if (ZOOM.Protection.protege(p) || p.isPassenger() || p.isInWater() || !p.onGround()) return false
  if (!p.level.getEntitiesOfClass(ZOOM.Monstre, p.getBoundingBox().inflate(12)).isEmpty()) return false
  var r = atheriaFilScenario(p, l)
  if (!r) return false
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
        FIL.etat[p.username] = s = { cle: cle, attente: 0, rappels: 0, prochainAppel: s ? s.prochainAppel : 0, seuil: FIL.premierSec }
      }
      // zoom de repérage : une fois par étape (gardé dans les données du joueur), et une fois de plus au 1er rappel
      var dz = p.persistentData.getInt('atheria_fil_zoom_' + e.hex)
      if (dz == 0 && FIL.etapes[e.hex] && atheriaFilZoom(p, e)) p.persistentData.putInt('atheria_fil_zoom_' + e.hex, 1)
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
})
