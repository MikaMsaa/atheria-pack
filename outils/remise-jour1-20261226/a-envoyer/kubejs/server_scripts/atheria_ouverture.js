// Atheria - ouverture du jour 1 (Mika 3/12) : tous les nouveaux joueurs se réveillent enfermés dans les cabanes
// du hameau (plusieurs par cabane s'il le faut), attendent que tout le monde soit là, regardent ensemble la vidéo
// tournée par Mika (chat et vocal coupés), puis les portes s'ouvrent : le chien gratte à la porte de chaque cabane.
//
// Commandes (opérateurs) :
// Mika 26/12 : après la remise à neuf (données du serveur vides), le mode est déjà actif, sans rien taper, jusqu'à « lancer ».
//   /atheria_ouverture activer      pour le remettre après « fin » (répétition) : les nouveaux joueurs sont retenus
//   /atheria_ouverture lancer       tout le monde est là : vidéo pour tous, puis libération à la fin de la vidéo
//   /atheria_ouverture liberer <j>  libère un joueur tout de suite (sans vidéo)
//   /atheria_ouverture fin          fin du mode jour 1 : on revient à l'arrivée normale (libère ceux qui restent)
//   /atheria_ouverture etat         où en est-on (mode, joueurs par cabane)
// Après « lancer », les retardataires du jour 1 sont enfermés à leur tour, voient la vidéo dès que leur jeu est
// chargé (signal du mod atheria_accueil), puis sont libérés. Le mode s'arrête seul 24 h après « lancer ».
// Une déconnexion pendant la vidéo : elle repart à la reconnexion. Hors du mode, rien ne change (atheria_intro_video.js).
//
// Mika 18/12 (« aucune faille n'est tolérée ») :
//  - personne ne reste seul dans une case : voir « Répartition » plus bas ;
//  - « lancer » ne part tout de suite que chez les joueurs dont le jeu est chargé ; chez les autres, dès qu'il l'est ;
//  - « etat » dit qui charge encore, qui est seul, et qui est en ligne sans être retenu (il ne verrait pas la vidéo) ;
//  - la fin de la vidéo est suivie de deux façons (signal du script client ET suivi du lecteur Conditional Videos) ;
//  - une vidéo qui ne se ferme pas : fermée par le serveur au bout de 6 min, ou à la main avec « liberer » ;
//  - NE JAMAIS poser le fichier vidéo dans /videos du SERVEUR : Conditional Videos l'enverrait alors à chaque joueur
//    par la connexion du jeu (293 Mo par joueur, d'un bloc). Le fichier arrive chez les joueurs avec le pack.
// Cabanes : 7 cabanes fermées du hameau (carte gelée, relevé du 3/12 ; cases libres relevées le 18/12) : les 3 premières
// places sont les places d'origine, les suivantes servent quand on entasse. Porte, point devant la porte.
var OUV = {
  cabanes: [
    {"porte":[2410,66,-2760],"devant":[2411.5,66,-2759.5],"boite":[2406,2410,66,69,-2761,-2758],"places":[[2407.5,66,-2759.5],[2408.5,66,-2758.5],[2408.5,66,-2760.5],[2408.5,66,-2759.5],[2409.5,66,-2759.5],[2409.5,66,-2758.5]],"yaw":-90},
    {"porte":[2410,66,-2753],"devant":[2411.5,66,-2752.5],"boite":[2405,2410,66,69,-2754,-2751],"places":[[2406.5,66,-2752.5],[2407.5,66,-2751.5],[2407.5,66,-2753.5],[2407.5,66,-2752.5],[2408.5,66,-2753.5],[2408.5,66,-2752.5],[2408.5,66,-2751.5],[2409.5,66,-2753.5],[2409.5,66,-2752.5],[2409.5,66,-2751.5]],"yaw":-90},
    {"porte":[2410,67,-2746],"devant":[2411.5,67,-2745.5],"boite":[2406,2410,67,70,-2747,-2744],"places":[[2407.5,67,-2745.5],[2408.5,67,-2746.5],[2408.5,67,-2744.5],[2408.5,67,-2745.5],[2409.5,67,-2746.5],[2409.5,67,-2745.5],[2409.5,67,-2744.5]],"yaw":-90},
    {"porte":[2410,66,-2767],"devant":[2411.5,66,-2766.5],"boite":[2406,2410,66,69,-2768,-2765],"places":[[2407.5,66,-2766.5],[2408.5,66,-2765.5],[2408.5,66,-2767.5],[2408.5,66,-2766.5],[2409.5,66,-2767.5],[2409.5,66,-2766.5],[2409.5,66,-2765.5]],"yaw":-90},
    {"porte":[2416,67,-2749],"devant":[2415.5,67,-2748.5],"boite":[2417,2421,67,70,-2751,-2747],"places":[[2420.5,67,-2748.5],[2419.5,67,-2749.5],[2418.5,67,-2750.5],[2417.5,67,-2750.5],[2417.5,67,-2749.5],[2417.5,67,-2748.5],[2417.5,67,-2747.5],[2418.5,67,-2749.5],[2418.5,67,-2748.5],[2418.5,67,-2747.5],[2419.5,67,-2748.5]],"yaw":90},
    {"porte":[2417,67,-2758],"devant":[2416.5,67,-2757.5],"boite":[2418,2421,67,70,-2759,-2756],"places":[[2419.5,67,-2757.5],[2418.5,67,-2758.5],[2418.5,67,-2756.5],[2418.5,67,-2757.5]],"yaw":90},
    {"porte":[2416,67,-2766],"devant":[2415.5,67,-2765.5],"boite":[2417,2421,67,70,-2767,-2764],"places":[[2419.5,67,-2765.5],[2418.5,67,-2764.5],[2418.5,67,-2766.5],[2417.5,67,-2766.5],[2417.5,67,-2765.5],[2417.5,67,-2764.5],[2418.5,67,-2765.5]],"yaw":90}
  ],
  video: 'atheria_ouverture',          // objectif scoreboard = condition Conditional Videos (videos/atheria_ouverture.mp4)
  signalMaxMs: 40000,                  // vidéo lancée au plus tard 40 s après l'arrivée d'un retardataire
  sansVideoMs: 60000,                  // aucune vidéo ouverte 60 s après le lancement (fichier absent) : libération
  videoMs: 118000,                     // durée du film (1 min 58)
  videoMaxMs: 6 * 60000,               // garde-fou : vidéo fermée et libération 6 min après le lancement (vidéo de 1 min 58)
  base: 3,                             // on remplit une cabane jusqu'à 3 avant d'en ouvrir une autre
  dureeModeMs: 24 * 3600000,           // le mode jour 1 s'arrête seul 24 h après « lancer »
  joueurs: {}                          // en mémoire : nom -> { phase: 'attente'|'pret'|'video', depuis, ouverte }
}

function ouvAction(p, icone, texte, couleur) {
  if (typeof atheriaHudAction == 'function') atheriaHudAction(p, icone, texte, couleur)
  else p.setStatusMessage(Text.of(texte))
}

function ouvEtat(server) {
  var brut = String(server.persistentData.getString('atheria_ouverture') || '')
  // jamais rien d'écrit = remise à neuf, ouverture pas encore faite : on retient. « lancer » et « fin » écrivent leur mode, qui
  // reste après un redémarrage : le blocage ne revient donc jamais tout seul
  try { return brut ? JSON.parse(brut) : { mode: /DedicatedServer/.test('' + server) ? 'attente' : 'off', cab: {} } } catch (e) { return { mode: 'off', cab: {} } }
}
function ouvEcrire(server, e) { server.persistentData.putString('atheria_ouverture', JSON.stringify(e)) }

// Joueur à retenir ? (mode actif, pas encore libéré, n'a jamais fait l'arrivée normale)
function atheriaOuvertureRetient(p) {
  if (!/DedicatedServer/.test('' + p.server)) return false
  var e = ouvEtat(p.server)
  if (e.mode == 'off') return false
  if (e.mode == 'video' && e.depuis && Date.now() - e.depuis > OUV.dureeModeMs) { e.mode = 'off'; ouvEcrire(p.server, e); return false }
  return !p.tags.contains('atheria_ouverture_libre') && !p.tags.contains('atheria_intro_vue')
}

// ---------- Répartition dans les cabanes (Mika 18/12 : personne seul dans une case, entassés s'il y a du monde) ----------
// Sur les joueurs retenus EN LIGNE :
//  - on remplit une cabane jusqu'à 3 avant d'en ouvrir une autre ;
//  - celui qui ouvrirait une cabane tout seul va plutôt en 4e dans une cabane pleine ; dès que le suivant arrive, ces
//    deux-là ouvrent la cabane suivante ensemble (un seul déplacement, pour un seul joueur) ;
//  - une déconnexion laisse quelqu'un seul : un 4e d'une autre cabane le rejoint, sinon il rejoint la cabane occupée
//    la moins pleine ;
//  - les 7 cabanes pleines : on entasse dans la moins pleine (cases libres d'abord, puis à plusieurs par case).
// Seuls cas où un joueur est seul : le tout premier arrivé tant que le deuxième n'est pas là, et un retardataire qui
// arrive après la vidéo des autres (plus personne à déplacer).
// occ : une liste de noms par cabane, dans l'ordre d'arrivée ; places : nombre de cases libres par cabane.
function ouvChoisir(occ, places, base) {
  var i, n = occ.length, m = -1
  for (i = 0; i < n; i++) if (occ[i].length == 1) return i
  for (i = 0; i < n; i++) if (occ[i].length > 0 && occ[i].length < base) return i
  for (i = 0; i < n; i++) {
    if (!occ[i].length) continue
    if (m < 0 || occ[i].length < occ[m].length || (occ[i].length == occ[m].length && places[i] - occ[i].length > places[m] - occ[m].length)) m = i
  }
  // plus de 2 par place : on ouvre la cabane vide suivante. Après une coupure pendant la vidéo, tout le monde revient d'un
  // coup et personne n'est plus déplacé : les 30 se retrouvaient dans la cabane 1 (banc, 25/12)
  if (m >= 0 && occ[m].length >= 2 * places[m]) for (i = 0; i < n; i++) if (!occ[i].length) return i
  return m < 0 ? 0 : m
}

// Rend la liste des déplacements [nom, cabane] à faire pour que personne ne soit seul (occ est modifié).
function ouvEquilibrer(occ, places, base) {
  var moves = [], n = occ.length, i, tours = 0
  var plusPleine = () => { var m = -1; for (var k = 0; k < n; k++) if (occ[k].length > base && (m < 0 || occ[k].length > occ[m].length)) m = k; return m }
  var deplacer = (de, vers) => { var nom = occ[de].pop(); occ[vers].push(nom); moves.push([nom, vers]) }
  while (tours++ < 100) {
    var total = 0, trop = 0, vide = -1, seul = -1
    for (i = 0; i < n; i++) {
      total += occ[i].length
      if (occ[i].length > base) trop += occ[i].length - base
      if (!occ[i].length && vide < 0) vide = i
      if (occ[i].length == 1 && seul < 0) seul = i
    }
    // quelqu'un est seul : un joueur en trop ailleurs le rejoint, sinon il rejoint la cabane occupée la moins pleine
    if (seul >= 0 && total >= 2) {
      var d = plusPleine()
      if (d >= 0) { deplacer(d, seul); continue }
      var m = -1
      for (i = 0; i < n; i++) if (i != seul && occ[i].length && (m < 0 || occ[i].length < occ[m].length)) m = i
      if (m >= 0) { deplacer(seul, m); continue }
    }
    // deux joueurs en trop et une cabane vide : ils l'ouvrent à deux (les derniers arrivés des cabanes les plus pleines)
    if (trop >= 2 && vide >= 0) { deplacer(plusPleine(), vide); deplacer(plusPleine(), vide); continue }
    break
  }
  // un joueur déplacé plusieurs fois dans le même calcul : seule sa dernière cabane compte
  var dernier = {}, ordre = []
  moves.forEach(mv => { if (dernier[mv[0]] == null) ordre.push(mv[0]); dernier[mv[0]] = mv[1] })
  return ordre.map(nom => [nom, dernier[nom]])
}

// Joueurs retenus en ligne, par cabane, dans l'ordre d'arrivée
function ouvOccupation(server, e, sauf) {
  var occ = OUV.cabanes.map(() => [])
  server.players.forEach(p => {
    var n = '' + p.username
    if (n == sauf || e.cab[n] == null || !OUV.cabanes[e.cab[n]] || !p.tags.contains('atheria_ouverture_retenu')) return
    occ[e.cab[n]].push(n)
  })
  occ.forEach(l => l.sort((x, y) => ((e.rang && e.rang[x]) || 0) - ((e.rang && e.rang[y]) || 0)))
  return occ
}

// Première case libre de la cabane pour ce joueur (au-delà : à plusieurs par case)
function ouvCase(e, occ, n) {
  var i = e.cab[n], prises = {}, nb = OUV.cabanes[i].places.length
  occ[i].forEach(k => { if (k != n && e.place[k] != null) prises[e.place[k]] = true })
  for (var k = 0; k < nb; k++) if (!prises[k]) return k
  return Math.max(0, occ[i].length - 1) % nb
}

// Applique des déplacements [nom, cabane] : nouvelle cabane, nouvelle case, téléportation, porte fermée, un mot au joueur
function ouvDeplacer(server, e, occ, moves, sauf) {
  moves.forEach(mv => {
    var n = mv[0]
    e.cab[n] = mv[1]; delete e.place[n]
    e.place[n] = ouvCase(e, occ, n)
  })
  ouvEcrire(server, e)
  moves.forEach(mv => {
    var q = server.playerList.getPlayerByName(mv[0])
    if (!q || mv[0] == sauf) return
    ouvPlacer(q)
    ouvPorte(server, OUV.cabanes[mv[1]], false)
    ouvAction(q, 'minecraft:oak_door', 'On te change de case : personne n\'attend seul.', 'ambre')
    console.info('[Atheria ouverture] ' + mv[0] + ' déplacé dans la cabane ' + (mv[1] + 1) + ' (personne seul)')
  })
}

// Donne une cabane et une case au joueur qui arrive (les autres ne bougent que pour que personne ne soit seul)
function ouvAttribuer(p) {
  var s = p.server, e = ouvEtat(s), n = '' + p.username
  e.cab = e.cab || {}; e.place = e.place || {}; e.rang = e.rang || {}
  delete e.cab[n]; delete e.place[n]
  var places = OUV.cabanes.map(c => c.places.length)
  var occ = ouvOccupation(s, e, n)
  var i = ouvChoisir(occ, places, OUV.base)
  occ[i].push(n)
  e.seq = (e.seq || 0) + 1; e.rang[n] = e.seq
  e.cab[n] = i
  e.place[n] = ouvCase(e, occ, n)
  // avant « lancer » seulement : après, les autres regardent la vidéo, on ne déplace plus personne
  var moves = e.mode == 'attente' ? ouvEquilibrer(occ, places, OUV.base) : []
  ouvDeplacer(s, e, occ, moves, n)
}

// Toutes les 5 s avant « lancer » : oublie les joueurs partis et regroupe celui qu'un départ a laissé seul
function ouvVeiller(server) {
  var e = ouvEtat(server)
  if (e.mode != 'attente' || !e.cab) return
  e.place = e.place || {}; e.rang = e.rang || {}
  var change = false
  Object.keys(e.cab).forEach(k => {
    var q = server.playerList.getPlayerByName(k)
    if (q && q.tags.contains('atheria_ouverture_retenu')) return
    delete e.cab[k]; delete e.place[k]; delete e.rang[k]; change = true
  })
  var occ = ouvOccupation(server, e, null)
  var moves = ouvEquilibrer(occ, OUV.cabanes.map(c => c.places.length), OUV.base)
  if (moves.length || change) ouvDeplacer(server, e, occ, moves, null)
}

function ouvCabane(p) {
  var e = ouvEtat(p.server), n = '' + p.username
  if (e.cab == null || e.cab[n] == null || !OUV.cabanes[e.cab[n]]) { ouvAttribuer(p); e = ouvEtat(p.server) }
  var c = OUV.cabanes[e.cab[n]]
  return { c: c, place: c.places[((e.place && e.place[n]) || 0) % c.places.length] }
}

function ouvPlacer(p) {
  var r = ouvCabane(p)
  p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + r.place[0] + ' ' + r.place[1] + ' ' + r.place[2] + ' ' + r.c.yaw + ' 0')
  // 11/12 : l'arrivée protégée (atheria_arrivee.js) retient le joueur là où il s'est connecté et l'y ramenait à chaque
  // tick : tant que son jeu chargeait, il restait au point d'apparition au lieu d'être dans sa cabane. On la fait
  // tenir dans la cabane : c'est ce terrain-là que son jeu doit charger.
  if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) {
    var a = ARRIVEE.attente[p.username]
    a.x = r.place[0]; a.y = r.place[1]; a.z = r.place[2]
  }
}

// 11/12 : la liste des joueurs retenus est en mémoire, un /reload des scripts la vidait. Les joueurs restaient enfermés
// (étiquette atheria_ouverture_retenu) mais « lancer » répondait « vidéo lancée pour 0 joueur ». On la reconstruit à
// partir de l'étiquette : toutes les 5 s et juste avant « lancer ».
function ouvRetrouver(server) {
  var e = ouvEtat(server)
  if (e.mode == 'off') return
  server.players.forEach(p => {
    if (OUV.joueurs[p.username] || !p.tags.contains('atheria_ouverture_retenu')) return
    OUV.joueurs[p.username] = { phase: e.mode == 'video' ? 'pret' : 'attente', depuis: Date.now() }
    console.info('[Atheria ouverture] ' + p.username + ' retrouvé dans sa cabane (' + OUV.joueurs[p.username].phase + ')')
  })
}

// Ouvre ou ferme la porte d'une cabane (les deux moitiés, avec le grincement de la porte)
function ouvPorte(server, c, ouverte) {
  try {
    var BlockPos = Java.loadClass('net.minecraft.core.BlockPos'), DoorBlock = Java.loadClass('net.minecraft.world.level.block.DoorBlock')
    var lvl = server.overworld(), pos = new BlockPos(c.porte[0], c.porte[1], c.porte[2]), st = lvl.getBlockState(pos)
    if (st.getBlock() instanceof DoorBlock) st.getBlock().setOpen(null, lvl, st, pos, ouverte)
  } catch (e) { console.warn('[Atheria ouverture] porte ' + c.porte + ' : ' + e) }
}

function ouvDansCabane(p, c) {
  var b = c.boite
  return p.x > b[0] - 0.4 && p.x < b[1] + 0.4 && p.y > b[2] - 1.5 && p.y < b[3] + 0.5 && p.z > b[4] - 0.4 && p.z < b[5] + 0.4
}

function ouvRetenir(p) {
  p.addTag('atheria_ouverture_retenu')
  // changement direct, pas la commande « gamemode » : elle écrivait « Votre mode de jeu a été changé » dans le chat du
  // joueur, à l'entrée dans la case puis au réveil (vrai client, 24/12)
  p.setGameMode('adventure')
  ouvAttribuer(p)
  ouvPlacer(p)
  ouvPorte(p.server, ouvCabane(p).c, false)
  var e = ouvEtat(p.server)
  OUV.joueurs[p.username] = { phase: e.mode == 'video' ? 'pret' : 'attente', depuis: Date.now() }
  p.server.runCommandSilent('scoreboard objectives add ' + OUV.video + ' dummy')
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' ' + OUV.video + ' 0')
}

// Le lecteur dit lui-même au serveur quand il charge, joue et finit (Conditional Videos, PlaybackSessions) : on s'en
// sert en plus du signal du script client, pour qu'un signal perdu ne laisse personne enfermé ni ne coupe une vidéo.
var OUV_CV = null
function ouvLecteurOccupe(p) {
  try {
    if (OUV_CV == null) OUV_CV = Java.loadClass('org.mateof24.conditionalvideos.world.PlaybackSessions')
    return !!OUV_CV.isBusy(p)
  } catch (e) { OUV_CV = false; return null }
}
function ouvPret(p) { return p.tags.contains('atheria_monde_pret') }

// Vidéo pour ce joueur (score 0 -> 1 : Conditional Videos ne réagit qu'à un changement)
function ouvVideo(p) {
  var j = OUV.joueurs[p.username]
  if (!j) return
  // déconnecté 2 fois pendant son film (jeu qui fige plus de 30 s en l'ouvrant) : à son retour il se réveille sans film,
  // au lieu de tourner en rond toute la soirée (vrai jeu, 25/12)
  var essais = p.persistentData.getInt('atheria_ouverture_films')
  if (essais >= 2) { atheriaOuvertureLiberer(p, 'film coupé 2 fois'); return }
  p.persistentData.putInt('atheria_ouverture_films', essais + 1)
  j.phase = 'video'; j.depuis = Date.now(); j.ouverte = false; j.lecteur = false; j.libre = 0
  p.addTag('atheria_muet') // vocal coupé (extension Simple Voice Chat du mod atheria_accueil) et chat coupé (plus bas)
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' ' + OUV.video + ' 1')
  console.info('[Atheria ouverture] vidéo pour ' + p.username)
}

function atheriaOuvertureLiberer(p, raison) {
  var n = p.username
  delete OUV.joueurs[n]
  var e = ouvEtat(p.server)
  var c = e.cab && e.cab[n] != null && OUV.cabanes[e.cab[n]] ? OUV.cabanes[e.cab[n]] : OUV.cabanes[0]
  // libéré autrement que par la fin de sa vidéo : on ferme la vidéo si elle est encore à l'écran (figée, ou « liberer »)
  if (!/^fin de la vidéo/.test('' + raison)) p.server.runCommandSilent('conditionalvideos stop ' + n)
  if (e.cab) { delete e.cab[n]; if (e.place) delete e.place[n]; if (e.rang) delete e.rang[n]; ouvEcrire(p.server, e) }
  p.removeTag('atheria_muet')
  p.removeTag('atheria_ouverture_retenu')
  p.addTag('atheria_ouverture_libre')
  p.persistentData.remove('atheria_ouverture_films')
  p.server.runCommandSilent('scoreboard players set ' + n + ' ' + OUV.video + ' 0')
  p.setGameMode('survival')
  // l'arrivée normale ne rejouera ni la vidéo d'intro ni le zoom (atheria_intro_video.js)
  p.persistentData.putBoolean('atheria_intro_lancee', true)
  p.persistentData.putBoolean('atheria_intro_commencee', true)
  p.addTag('atheria_intro_vue')
  p.persistentData.putLong('atheria_dida_depuis', Date.now() + 6000) // bannières du didacticiel après le réveil
  if (typeof atheriaCineFin == 'function') atheriaCineFin(p)
  // réveil : noir, paupières, le chien gratte à la porte de SA cabane, court plan POV sur le chien et « Suis-le »
  p.server.runCommandSilent('atheria_accueil reveil ' + n + ' porte ' + c.devant[0] + ' ' + c.devant[1] + ' ' + c.devant[2])
  // la porte s'ouvre pendant que les yeux s'ouvrent : le chien est derrière (il apparaît à 4 s)
  p.server.scheduleInTicks(90, () => ouvPorte(p.server, c, true))
  console.info('[Atheria ouverture] ' + n + ' libéré (' + raison + ')')
  // Mika 12/12 : 1 h 30 après la libération du hameau, l'attaque de Longoni (atheria_live_siege.js) ; pas pour un essai
  // ni pour un joueur libéré à la main avant la vidéo
  try { if (e.mode == 'video' && typeof atheriaSiegeDepuisOuverture === 'function') atheriaSiegeDepuisOuverture(p.server) } catch (err) { console.error('[Atheria ouverture] siège : ' + err) }
}

PlayerEvents.loggedIn(event => {
  var p = event.player
  if (!atheriaOuvertureRetient(p)) {
    // libéré d'avance mais resté en aventure (arrêt du serveur au mauvais moment)
    if (p.tags.contains('atheria_ouverture_retenu')) { p.removeTag('atheria_ouverture_retenu'); p.removeTag('atheria_muet'); p.setGameMode('survival') }
    return
  }
  ouvRetenir(p)
})

PlayerEvents.loggedOut(event => {
  var p = event.player
  delete OUV.joueurs[p.username]
  p.removeTag('atheria_muet')
  if (p.tags.contains('atheria_ouverture_retenu')) {
    p.server.runCommandSilent('scoreboard players set ' + p.username + ' ' + OUV.video + ' 0')
    // sa place est rendue : il en retrouvera une à son retour, et « ouvVeiller » regroupe celui qu'il laisse seul
    var e = ouvEtat(p.server), n = '' + p.username
    if (e.cab && e.cab[n] != null) { delete e.cab[n]; if (e.place) delete e.place[n]; if (e.rang) delete e.rang[n]; ouvEcrire(p.server, e) }
  }
})

// Fin de la vidéo (écran fermé) ou vidéo ouverte : signaux de client_scripts/atheria_intro_video.js
NetworkEvents.dataReceived('atheria_video_ouverte', event => {
  var j = OUV.joueurs[event.player.username]
  if (j && j.phase == 'video') j.ouverte = Date.now()
})
NetworkEvents.dataReceived('atheria_video_fermee', event => {
  var p = event.player, j = OUV.joueurs[p.username]
  if (j && j.phase == 'video' && j.ouverte) atheriaOuvertureLiberer(p, 'fin de la vidéo')
})

// Chat coupé pendant la vidéo (messages et commandes de discussion)
PlayerEvents.chat(event => {
  if (!event.player.tags.contains('atheria_muet')) return
  ouvAction(event.player, 'minecraft:bell', 'Le chat revient juste après la vidéo.', 'ambre')
  event.cancel()
})
NativeEvents.onEvent('net.neoforged.neoforge.event.CommandEvent', event => {
  try {
    var r = event.getParseResults(), p = r.getContext().getSource().getPlayer()
    if (!p || !p.getTags().contains('atheria_muet') || p.hasPermissions(2)) return
    var c = ('' + r.getReader().getString()).split(' ')[0].toLowerCase()
    if (['msg', 'tell', 'w', 'me', 'teammsg', 'tm', 'say'].indexOf(c) < 0) return
    event.setCanceled(true)
  } catch (e) {}
})

// Portes verrouillées : un joueur retenu ne peut pas ouvrir de porte, ni de trappe ou de portillon
BlockEvents.rightClicked(event => {
  if (!event.player || !event.player.tags.contains('atheria_ouverture_retenu')) return
  var id = '' + event.block.id
  if (/_door$|_trapdoor$|_fence_gate$/.test(id)) {
    ouvAction(event.player, 'minecraft:iron_door', 'C\'est fermé de l\'extérieur. Attends les autres.', 'ambre')
    event.cancel()
  }
})

ServerEvents.tick(event => {
  var s = event.server
  if (s.tickCount % 10) return
  if (s.tickCount % 100 == 0) { ouvRetrouver(s); ouvVeiller(s) }
  var noms = Object.keys(OUV.joueurs)
  if (!noms.length) return
  var e = null
  noms.forEach(n => {
    var p = s.playerList.getPlayerByName(n)
    if (!p) { delete OUV.joueurs[n]; return }
    var j = OUV.joueurs[n]
    if (!e) e = ouvEtat(s)
    // la vidéo est lancée mais ce joueur est resté « en attente » (22/12, vu au banc : après « kubejs reload
    // server-scripts », la commande « lancer » agit sur l'ancienne mémoire du script et personne ne sortait) : il suit
    if (j.phase == 'attente' && e.mode == 'video') { j.phase = 'pret'; j.depuis = Date.now() }
    // reste dans sa cabane
    var c = e.cab && e.cab[n] != null ? OUV.cabanes[e.cab[n]] : null
    if (!c) { c = ouvCabane(p).c; e = ouvEtat(s) }   // place perdue (données abîmées) : on lui en redonne une
    if (!ouvDansCabane(p, c)) ouvPlacer(p)
    if (s.tickCount % 400 == 0) {
      s.runCommandSilent('effect give ' + n + ' minecraft:saturation 30 0 true')
      if (j.phase == 'attente') {
        var nb = Object.keys(OUV.joueurs).length
        ouvAction(p, 'minecraft:clock', 'Les portes s\'ouvriront quand tout le monde sera là. Survivants arrivés : ' + nb, 'ambre')
      }
    }
    // retardataire : vidéo dès que son jeu est chargé et calme (tag du mod atheria_accueil), ou au bout de 40 s
    if (j.phase == 'pret' && (ouvPret(p) || Date.now() - j.depuis > OUV.signalMaxMs)) ouvVideo(p)
    if (j.phase == 'video') {
      var d = Date.now() - j.depuis
      // suivi du lecteur (les 3 premières secondes ne comptent pas : « occupé » est vrai dès l'ordre de lecture)
      var occupe = d > 3000 ? ouvLecteurOccupe(p) : null
      if (occupe === true) { j.lecteur = true; j.libre = 0 }
      // lecteur muet : une fin dont le signal s'est perdu, mais jamais avant la durée du film. Un jeu qui fige 30 s en
      // l'ouvrant ne donne plus de nouvelles non plus : son joueur était réveillé derrière son film (vrai jeu, 25/12)
      else if (occupe === false && j.lecteur && ++j.libre >= 4 && (j.ouverte ? Date.now() - j.ouverte > OUV.videoMs : d > OUV.sansVideoMs)) { atheriaOuvertureLiberer(p, 'fin de la vidéo (lecteur)'); return }
      if (!j.ouverte && !j.lecteur && d > OUV.sansVideoMs) atheriaOuvertureLiberer(p, 'vidéo jamais ouverte')
      else if (d > OUV.videoMaxMs) atheriaOuvertureLiberer(p, 'durée maximale')
    }
  })
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var dire = (ctx, s) => { ctx.source.sendSystemMessage(Text.of(s)); return 1 }
  event.register(Commands.literal('atheria_ouverture').requires(src => src.hasPermission(2))
    .then(Commands.literal('activer').executes(ctx => {
      var s = ctx.source.server, e = ouvEtat(s)
      // « activer » tapé par erreur après « lancer » : on ne remet pas les retardataires en attente
      if (e.mode == 'video') return dire(ctx, 'La vidéo est déjà lancée : les retardataires la voient en arrivant. Pour refaire attendre tout le monde : /atheria_ouverture fin, puis /atheria_ouverture activer.')
      // répartition neuve à chaque activation (les essais d'avant ne faussent pas le remplissage des cabanes)
      if (e.mode == 'off' || !e.mode) { e.cab = {}; e.place = {}; e.rang = {}; e.seq = 0 }
      e.mode = 'attente'; e.cab = e.cab || {}; delete e.depuis
      ouvEcrire(s, e)
      // une répétition faite avant (compte à rebours, attaque d'essai) ne doit pas bloquer celui du vrai soir
      var efface = false
      try { efface = typeof atheriaSiegeRemettre === 'function' && atheriaSiegeRemettre(s) } catch (x) { console.error('[Atheria ouverture] siège : ' + x) }
      var n = 0
      s.players.forEach(p => { if (atheriaOuvertureRetient(p) && !OUV.joueurs[p.username]) { ouvRetenir(p); n++ } })
      return dire(ctx, 'Ouverture du jour 1 activée : les nouveaux joueurs se réveillent enfermés dans les cabanes du hameau (' + n + ' déjà en ligne). Quand tout le monde est là : /atheria_ouverture lancer'
        + (efface ? ' Le compte à rebours et l\'attaque d\'essai d\'avant sont effacés : le compte à rebours partira à la sortie des cases.' : ''))
    }))
    .then(Commands.literal('lancer').executes(ctx => {
      var s = ctx.source.server, e = ouvEtat(s)
      if (e.mode == 'off') return dire(ctx, 'Le mode n\'est pas activé : /atheria_ouverture activer d\'abord.')
      ouvRetrouver(s)
      if (e.mode == 'attente' && !Object.keys(OUV.joueurs).length) return dire(ctx, 'Personne dans les cases : rien n\'est lancé. Attends que les joueurs soient là (/atheria_ouverture etat).')
      ouvVeiller(s)   // dernier regroupement : personne seul au moment de la vidéo
      e = ouvEtat(s)
      // 22/12 : l'attente dans les cases dure souvent plus qu'une journée de jeu (15 min). Sans ça, la vidéo pouvait se
      // finir en pleine nuit et les premiers pas se faire dans le noir. Premier lancement : aube du jour en cours.
      if (e.mode == 'attente') {
        try { var niv = s.overworld(); niv.setDayTime(Math.floor(niv.getDayTime() / 24000) * 24000) } catch (x) { }
        ouvCorpsRetirer(s)
        // même raison qu'à « activer » : un essai d'attaque fait entre « activer » et ce premier « lancer »
        try { if (typeof atheriaSiegeRemettre === 'function') atheriaSiegeRemettre(s) } catch (x) { console.error('[Atheria ouverture] siège : ' + x) }
      }
      e.mode = 'video'; e.depuis = Date.now()
      ouvEcrire(s, e)
      var n = 0, charge = []
      Object.keys(OUV.joueurs).forEach(k => {
        var p = s.playerList.getPlayerByName(k), j = OUV.joueurs[k]
        if (!p || j.phase == 'video') return
        // jeu pas encore chargé (arrivé à l'instant) : la vidéo partira chez lui dès qu'il l'est, 40 s au plus
        if (ouvPret(p)) { ouvVideo(p); n++ } else { j.phase = 'pret'; j.depuis = Date.now(); charge.push(k) }
      })
      return dire(ctx, 'Vidéo lancée pour ' + n + ' joueur(s), chat et vocal coupés. Ils seront libérés à la fin de la vidéo.'
        + (charge.length ? ' Jeu encore en chargement chez ' + charge.join(', ') + ' : la vidéo part chez eux dès qu\'il est prêt.' : '')
        + ' Les retardataires d\'aujourd\'hui la verront en arrivant.')
    }))
    .then(Commands.literal('liberer').then(Commands.argument('joueurs', Arg.PLAYERS.create(event)).executes(ctx => {
      var liste = Arg.PLAYERS.getResult(ctx, 'joueurs'), n = 0
      liste.forEach(p => { if (p.tags.contains('atheria_ouverture_retenu')) { atheriaOuvertureLiberer(p, 'commande'); n++ } })
      return dire(ctx, n + ' joueur(s) libéré(s).')
    })))
    .then(Commands.literal('fin').executes(ctx => {
      var s = ctx.source.server, e = ouvEtat(s)
      e.mode = 'off'; ouvEcrire(s, e)
      var n = 0
      s.players.forEach(p => { if (p.tags.contains('atheria_ouverture_retenu')) { atheriaOuvertureLiberer(p, 'fin du mode'); n++ } })
      return dire(ctx, 'Mode jour 1 terminé (' + n + ' joueur(s) libéré(s)). Les nouveaux joueurs ont de nouveau l\'arrivée normale.')
    }))
    .then(Commands.literal('etat').executes(ctx => {
      var s = ctx.source.server, e = ouvEtat(s)
      e.cab = e.cab || {}
      var occ = ouvOccupation(s, e, null), total = 0, charge = 0, seuls = 0, libres = []
      var phases = { attente: 'attend', pret: 'vidéo dès que son jeu est chargé', video: 'regarde la vidéo' }
      var lignes = occ.map((l, i) => {
        total += l.length
        if (l.length == 1) seuls++
        return 'Case ' + (i + 1) + ' (' + l.length + ') : ' + (l.map(k => {
          var q = s.playerList.getPlayerByName(k), j = OUV.joueurs[k]
          var pret = q && ouvPret(q)
          if (!pret) charge++
          return k + (j && j.phase != 'attente' ? ' [' + phases[j.phase] + ']' : '') + (pret ? '' : ' [charge encore]')
        }).join(', ') || '-')
      })
      s.players.forEach(q => { if (!q.tags.contains('atheria_ouverture_retenu')) libres.push('' + q.username) })
      var modes = { off: 'arrêté', attente: 'les joueurs attendent dans les cases', video: 'vidéo lancée' }
      var t = 'Ouverture : ' + (modes[e.mode] || e.mode) + '. ' + total + ' joueur(s) dans les cases.\n' + lignes.join('\n')
      if (e.mode == 'attente') {
        t += '\n' + (total == 0 ? 'Personne dans les cases.' : charge ? charge + ' joueur(s) chargent encore leur jeu : attends quelques secondes avant « lancer ».' : 'Tout le monde est prêt : /atheria_ouverture lancer')
        if (seuls && total >= 2) t += '\nUn joueur est seul dans sa case : regroupement dans les 5 s.'
      }
      if (libres.length && e.mode == 'attente') t += '\nEn ligne mais PAS dans une case (ne verront pas la vidéo) : ' + libres.join(', ')
      return dire(ctx, t)
    })))
})

// Remise à neuf du jour 1 : seuls les blocs de la carte sont reposés, pas les entités. Un corps de joueur d'avant
// l'ouverture (bêta, répétition) restait donc sur la carte avec son contenu, et passé 30 minutes n'importe qui peut le
// fouiller. Une fois la saison ouverte, il disparaît dès que son tronçon se charge. Les corps d'après l'ouverture restent.
var OUV_MENAGE = { avant: global.atheriaSaisonDate(0, 0) }
function ouvCorpsAvant(e) { var t = e.nbt.getCompound('Death').getLong('Timestamp'); return t > 0 && t < OUV_MENAGE.avant }
// jamais discard() : le mod Corpse lâche alors tout le contenu au sol, et le premier passant ramassait les armes et les
// bons CAF de la bêta (banc, 25/12 : 36 cases pleines). setRemoved retire le corps avec ce qu'il contient.
function ouvCorpsOter(e) { if (!e.isRemoved()) e.setRemoved('discarded') }
// ceux du hameau sont chargés avant l'heure par les joueurs qui attendent dans les cases : la règle ci-dessous ne repasse
// pas sur eux, ils restaient devant tout le monde à la sortie (banc, 25/12). Retirés au premier « lancer ».
function ouvCorpsRetirer(server) {
  try {
    var n = 0
    server.overworld().getEntities().forEach(e => { if (('' + e.type) == 'corpse:corpse' && ouvCorpsAvant(e)) { ouvCorpsOter(e); n++ } })
    if (n) console.info('[Atheria ouverture] ' + n + ' corps de joueur d\'avant l\'ouverture retiré(s) au lancement')
  } catch (x) { console.error('[Atheria ouverture] corps d\'avant : ' + x) }
}
EntityEvents.spawned('corpse:corpse', event => {
  try {
    var e = event.entity
    if (Date.now() < OUV_MENAGE.avant || !ouvCorpsAvant(e)) return
    event.server.scheduleInTicks(1, () => ouvCorpsOter(e))
    console.info('[Atheria ouverture] corps de joueur d\'avant l\'ouverture retiré en ' + Math.floor(e.x) + ' ' + Math.floor(e.y) + ' ' + Math.floor(e.z))
  } catch (x) { }
})

// Même remise à neuf pour les objets au sol. Dans un tronçon déchargé ils ne vieillissent pas : un tout nouveau joueur
// ramassait 48 bons CAF d'avant la remise en marchant vers Longoni (banc, 25/12). Passé l'ouverture, chaque objet lâché
// est marqué ; un objet relu du disque sans cette marque date d'avant et n'est pas remis au monde.
// Durée de vie infinie (-32768) = posé exprès sur la carte : gardé.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
  try {
    var e = event.getEntity()
    if (('' + e.type) != 'minecraft:item' || event.getLevel().isClientSide() || Date.now() < OUV_MENAGE.avant) return
    if (!event.loadedFromDisk()) e.addTag('atheria_sol')
    else if (!e.getTags().contains('atheria_sol') && e.getAge() != -32768) event.setCanceled(true)
  } catch (x) { console.error('[Atheria ouverture] objet au sol : ' + x) }
})

// Remise à neuf du jour 1, suite : la porte du district. Ses battants tiennent par 2 colles Create, qui sont des entités,
// et sa fonction de pose (datapack atheria_porte_district) ne les voit pas tant que le serveur est vide : il est en pause,
// les blocs se chargent à la demande mais pas les entités. Lancée depuis la console, elle ajoute 2 colles sans retirer
// les anciennes ni un battant resté en mouvement. Avec des données neuves, elle part donc une fois, à la première
// connexion, zone et entités chargées, et son résultat est contrôlé. Sans le datapack (banc), rien ne se passe.
// La même pose corrige une porte remise par ses régions alors que ses colles sont restées ailleurs (panneau d'un bloc du 20/12).
var OUV_PORTE = { zone: '2464 -2962 2508 -2952', troncons: [[154, -186], [155, -186], [156, -186], [154, -185], [155, -185], [156, -185]], enCours: false }
function atheriaOuverturePorte(server, essai) {
  var level = server.overworld(), CP = Java.loadClass('net.minecraft.world.level.ChunkPos')
  var finir = () => { server.runCommandSilent('forceload remove ' + OUV_PORTE.zone); OUV_PORTE.enCours = false }
  if (!OUV_PORTE.troncons.every(t => level.areEntitiesLoaded(CP.asLong(t[0], t[1])))) {
    if (essai < 12) server.scheduleInTicks(50, () => atheriaOuverturePorte(server, essai + 1))
    else { finir(); console.warn('[Atheria ouverture] porte du district : zone pas chargée après 30 s, nouvel essai à la prochaine connexion') }
    return
  }
  // dans la boîte de la porte : les x des colles, ou des battants en mouvement
  var voir = type => level.getEntities().filter(e => ('' + e.type).indexOf(type) >= 0 && e.x > 2464 && e.x < 2509 && e.z > -2962 && e.z < -2951).map(e => Math.floor(e.x))
  var avant = voir('create:super_glue').length
  server.runCommandSilent('function atheria_porte:poser')
  // la fonction pose la porte ouverte, puis le mécanisme la referme (6 s mesurées) : pendant le trajet les colles voyagent
  // dans les battants et ne se comptent pas, d'où un contrôle toutes les 5 s, 4 fois au plus
  var controler = reste => server.scheduleInTicks(100, () => {
    var colles = voir('create:super_glue'), enRoute = voir('contraption').length
    if ((colles.length != 2 || enRoute) && reste > 1) { controler(reste - 1); return }
    finir()
    if (colles.length != 2 || enRoute) { console.warn('[Atheria ouverture] porte du district : ' + colles.length + ' colle(s) et ' + enRoute + ' battant(s) en mouvement après 20 s, nouvel essai à la prochaine connexion'); return }
    server.persistentData.putBoolean('atheria_porte_reposee', true)
    // fermée : les 2 battants se touchent au milieu (colles en x 2483 et 2489) ; ouverte : rangés dans les montants (2477 et 2495)
    console.info('[Atheria ouverture] porte du district reposée, ' + (colles.every(x => x > 2479 && x < 2493) ? 'fermée' : 'ouverte') + ' (2 colles, ' + avant + ' avant)')
  })
  controler(4)
}
PlayerEvents.loggedIn(event => {
  var server = event.server
  if (OUV_PORTE.enCours || server.persistentData.getBoolean('atheria_porte_reposee')) return
  if (!server.functions.get('atheria_porte:poser').isPresent()) return
  OUV_PORTE.enCours = true
  server.runCommandSilent('forceload add ' + OUV_PORTE.zone)
  server.scheduleInTicks(100, () => atheriaOuverturePorte(server, 0))
})
