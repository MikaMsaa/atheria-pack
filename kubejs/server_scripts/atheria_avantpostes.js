// Atheria - avant-postes tenus par les alliances (Mika 22/11, idée validée ; refait le 16/12 : « pousser le système à fond
// en s'inspirant des meilleurs » : Far Cry, State of Decay, Rust ; revu le 16/12 à la demande de Mika : « encore plus
// visuel et parfaitement fonctionnel dans toutes les situations »).
// Cinq lieux de l'île se disputent entre alliances (équipes FTB Teams ; un joueur sans équipe compte comme sa propre alliance) :
//  - rester 3 minutes dans la zone (rayon 24 blocs autour du faisceau) sans alliance adverse présente = prise de
//    l'avant-poste ; une barre en haut de l'écran montre la progression ; si une autre alliance entre, la prise est
//    bloquée (« contesté »). Un joueur à terre ne compte pas ; un nouveau venu encore protégé du PvP ne bloque personne ;
//  - ON LE VOIT DE LOIN : un faisceau lumineux monte de chaque avant-poste, blanc s'il est libre, à la couleur de l'alliance
//    qui le tient (atheria_alliance_identite.js). Au sol, un cercle de poussière de la même couleur montre la zone
//    (rouge quand elle est disputée). Le socle (balise sur fer) ne se casse pas, ne saute pas, ne se pousse pas au piston,
//    et rien ne se pose au-dessus du faisceau. Il se pose sur un vrai sol plat, jamais sur un toit (atheria_terrain.js) ;
//  - L'ALERTE : dès qu'une prise commence, l'alliance qui tient l'avant-poste est prévenue (radio, bannière, carte, boussole) ;
//  - CHAQUE LIEU A SON AVANTAGE pour l'alliance qui le tient :
//      Total (carburant) : un bidon d'essence par heure dans la caisse (Mika 27/12 : « le stuff se génère une fois par heure ») ;
//      Kawéni (armurerie) : du butin militaire chaque heure dans la caisse ;
//      Dembéni (dispensaire) : du butin d'hôpital chaque heure dans la caisse ;
//      Chirongui (radio) : les largages annoncés au point près, au lieu d'un secteur de 300 blocs (atheria_largages.js) ;
//      Sada (port) : voyage depuis le district de Longoni (bouton de la carte des avant-postes, 5 bons, 10 s sans bouger).
//  - LA CAISSE DE L'AVANT-POSTE : les gains (2 bons par heure et par membre actif de l'alliance, plus l'avantage du lieu)
//    s'accumulent dans un tonneau au pied du faisceau, jusqu'à 30 bons et 3 livraisons (« stock » de l'avantage). Il
//    faut venir la vider ; n'importe qui peut la piller ;
//  - PAS DE GAIN SANS JOUEUR (Mika 27/12) : seuls comptent les membres connectés dans les 2 dernières heures. Personne : tout s'arrête ;
//  - RENDRE un avant-poste (Mika 27/12) : bouton de la carte ou /avantpostes rendre <clé>, chef et officiers seulement. L'alliance
//    qui le rend ne peut pas le reprendre avant 6 h (sinon rendre et reprendre en boucle rapporterait expérience et renommée) ;
//  - PAS DE PRISE HORS LIGNE : un avant-poste dont aucun membre n'est connecté ne peut pas être pris (sauf pendant une
//    soirée live). Il ne se défend pas tout seul pour autant : laissé 24 h (temps réel) sans visite, il redevient libre ;
//  - au plus 2 avant-postes par alliance, pour que les petites alliances aient leur chance ;
//  - un joueur seul qui rejoint une alliance lui apporte ses avant-postes (s'il reste de la place) ; une alliance
//    dissoute les rend.
// /avantpostes : la carte des avant-postes. Op : /avantpostes poser [clé] (repose les socles ; avec une clé : là où se
// tient l'opérateur) · /avantpostes etat.
var AP = {
  rayon: 24,
  dureePrise: 180,          // secondes de présence
  gainHeure: 2,
  caisseMax: 30,
  abandonHeures: 24,
  actifHeures: 2,           // après la déconnexion du dernier membre : 2 livraisons au plus, jamais une caisse pleine
  repriseHeures: 6,
  maxParAlliance: 2,
  alerteMs: 5 * 60 * 1000,  // au plus une alerte d'attaque toutes les 5 minutes par lieu
  voyage: { prix: 5, attente: 10, combat: 30 },
  // bêta 20/12 (Mika : « après l'avoir capturé, il n'y a pas de stuff instantanément, d'accord pour les 3 h mais au moins
  // juste après ») : la prise remplit la caisse tout de suite (bons d'une heure + l'avantage du lieu une fois).
  // Une même alliance n'a cette prime qu'une fois toutes les 6 h par lieu : se le repasser entre amis ne rapporte rien.
  primePriseHeures: 6, primeBonsMin: 4,
  lieux: [
    // [clé, nom, x, z, avantage]
    ['total', 'la station Total de la RN1', 2791, -553, 'carburant'],
    ['kaweni', 'Kawéni', 1503, -2369, 'armurerie'],
    ['dembeni', 'Dembéni', 2047, 255, 'dispensaire'],
    ['chirongui', 'Chirongui', 799, 3775, 'radio'],
    ['sada', 'Sada', -3937, 511, 'port']
  ],
  avantages: {
    carburant: { texte: 'un bidon d\'essence par heure dans la caisse', court: 'Essence', heures: 1, objet: 'atheria:bidon_essence', stock: 3 },
    armurerie: { texte: 'du butin militaire chaque heure dans la caisse', court: 'Butin militaire', heures: 1, table: 'atheria:chests/militaire', stock: 3 },
    dispensaire: { texte: 'du butin d\'hôpital chaque heure dans la caisse', court: 'Butin d\'hôpital', heures: 1, table: 'atheria:chests/hopital', stock: 3 },
    radio: { texte: 'les largages annoncés au point près', court: 'Largages au point près' },
    port: { texte: 'le voyage depuis le district de Longoni', court: 'Voyage depuis Longoni' }
  }
}
var AP_ETAT = null       // copie en mémoire de persistentData atheria_avantpostes
var AP_ANNEAUX = {}      // clé -> points du cercle au sol
var AP_VOYAGES = {}      // uuid -> heure de départ du compte à rebours

function atheriaAlliance(p) {
  // { id, nom } de l'équipe FTB du joueur, sinon le joueur lui-même
  try {
    var api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api()
    if (api.isManagerLoaded()) {
      var t = api.getManager().getTeamForPlayerID(p.uuid)
      if (t.isPresent()) {
        var team = t.get()
        if (!team.isPlayerTeam()) return { id: String(team.getId()), nom: String(team.getName().getString()) }
      }
    }
  } catch (e) { }
  return { id: String(p.uuid), nom: String(p.username) }
}

function atheriaApEtat(server) {
  if (AP_ETAT) return AP_ETAT
  var brut = String(server.persistentData.getString('atheria_avantpostes') || '')
  var e = null
  try { e = brut ? JSON.parse(brut) : null } catch (x) { e = null }
  if (!e) e = {}
  if (!e.vus) e.vus = {}   // uuid -> dernière minute où il était connecté
  AP.lieux.forEach(l => {
    if (!e[l[0]]) e[l[0]] = { tenu: null, nom: null, vu: 0, prise: null, avance: 0 }
    var s = e[l[0]]
    // Rhino relit les nombres JSON en décimaux : coordonnées de bloc et compteurs entiers
    s.avance = s.avance | 0; s.du = s.du | 0; s.duProd = s.duProd | 0; s.caisse = s.caisse | 0; s.lots = s.lots | 0
    if (s.socle) s.socle = { x: s.socle.x | 0, y: s.socle.y | 0, z: s.socle.z | 0 }
  })
  AP_ETAT = e
  return e
}

function atheriaApEcrire(server, e) {
  AP_ETAT = e
  server.persistentData.putString('atheria_avantpostes', JSON.stringify(e))
}

// le centre de la zone : le faisceau une fois posé, sinon le point prévu
function atheriaApCentre(l, s) { return s && s.socle ? [s.socle.x, s.socle.z] : [l[2], l[3]] }

// « l'avant-poste de Kawéni », « l'avant-poste de la station Total de la RN1 »
function atheriaApNom(l) { return 'l\'avant-poste de ' + l[1] }

function atheriaApBarre(server, l, s, texte, couleur, valeur) {
  var id = 'atheria:ap_' + l[0], c = atheriaApCentre(l, s)
  server.runCommandSilent('bossbar add ' + id + ' ""')
  server.runCommandSilent('bossbar set ' + id + ' max ' + AP.dureePrise)
  server.runCommandSilent('bossbar set ' + id + ' name ' + JSON.stringify({ text: (l[0] == 'total' ? 'Station Total' : l[1]) + ' · ' + texte }))
  server.runCommandSilent('bossbar set ' + id + ' color ' + couleur)
  server.runCommandSilent('bossbar set ' + id + ' value ' + Math.max(0, Math.min(AP.dureePrise, Math.round(valeur))))
  var r = AP.rayon + 16
  server.runCommandSilent('bossbar set ' + id + ' players @a[x=' + (c[0] - r) + ',y=-64,z=' + (c[1] - r) + ',dx=' + (2 * r) + ',dy=400,dz=' + (2 * r) + ']')
}

function atheriaApTenus(e, allianceId) {
  return AP.lieux.filter(l => e[l[0]].tenu == allianceId).length
}

// ---------------------------------------------------------------- le faisceau et la caisse
// socle : 3 x 3 blocs de fer posés SUR le sol, une balise au milieu, un verre de la couleur de l'alliance dessus,
// la caisse sur un coin. Rien de la carte n'est remplacé : le socle ne se pose que sur un carré plat et libre.
function atheriaApBlocs(so) {
  var l = []
  for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) l.push([so.x + dx, so.y, so.z + dz, 'minecraft:iron_block'])
  l.push([so.x, so.y + 1, so.z, 'minecraft:beacon'])
  return l
}

function atheriaApVerreVoulu(server, s) {
  var c = s.tenu && typeof atheriaAllianceCouleur === 'function' ? atheriaAllianceCouleur(server, s.tenu).bloc : null
  return c ? 'minecraft:' + c + '_stained_glass' : 'minecraft:air'
}

// remet le socle d'aplomb (tronçon chargé) : fer, balise, tonneau, verre à la bonne couleur
function atheriaApEntretien(server, l, s) {
  var so = s.socle, level = server.overworld(), BP = TERRAIN.BP
  if (!so || !level.isLoaded(BP.containing(so.x, so.y, so.z))) return false
  atheriaApBlocs(so).forEach(b => {
    if (atheriaTerrainId(level.getBlockState(BP.containing(b[0], b[1], b[2]))) != b[3]) server.runCommandSilent('setblock ' + b[0] + ' ' + b[1] + ' ' + b[2] + ' ' + b[3])
  })
  if (atheriaTerrainId(level.getBlockState(BP.containing(so.x + 1, so.y + 1, so.z + 1))) != 'minecraft:barrel') server.runCommandSilent('setblock ' + (so.x + 1) + ' ' + (so.y + 1) + ' ' + (so.z + 1) + ' minecraft:barrel[facing=up]{CustomName:\'"Caisse de l\\\'avant-poste"\'}')
  var voulu = atheriaApVerreVoulu(server, s)
  if (atheriaTerrainId(level.getBlockState(BP.containing(so.x, so.y + 2, so.z))) != voulu) server.runCommandSilent('setblock ' + so.x + ' ' + (so.y + 2) + ' ' + so.z + ' ' + voulu)
  s.aRefaire = false
  return true
}

function atheriaApRetirerSocle(server, so) {
  server.runCommandSilent('fill ' + (so.x - 1) + ' ' + so.y + ' ' + (so.z - 1) + ' ' + (so.x + 1) + ' ' + (so.y + 2) + ' ' + (so.z + 1) + ' minecraft:air')
}

// un socle resté debout près du point prévu (fer 3 x 3 sous une balise, à ciel ouvert), le plus proche d'abord, ou null
// shortcut: un socle coiffé d'un bloc n'est pas retrouvé (carte des hauteurs), à revoir si une remise à neuf garde des constructions de joueurs
function atheriaApSocleDebout(level, cx, cz, rayon) {
  var BP = TERRAIN.BP
  for (var d = 0; d <= rayon; d++) {
    for (var dx = -d; dx <= d; dx++) for (var dz = -d; dz <= d; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) != d) continue
      var x = cx + dx, z = cz + dz, haut = level.getHeight(TERRAIN.HM.MOTION_BLOCKING_NO_LEAVES, x, z)
      for (var y = haut - 1; y >= haut - 2; y--) {   // la balise, ou le verre de couleur posé dessus
        if (atheriaTerrainId(level.getBlockState(BP.containing(x, y, z))) != 'minecraft:beacon') continue
        var so = { x: x, y: y - 1, z: z }
        if (atheriaApBlocs(so).every(b => atheriaTerrainId(level.getBlockState(BP.containing(b[0], b[1], b[2]))) == b[3])) return so
      }
    }
  }
  return null
}

// pose le socle : cherche un carré plat de 5 x 5 (à défaut 3 x 3) de vrai sol au plus près du point prévu
function atheriaApPoser(server, l, ici) {
  var cx = ici ? ici.x : l[2], cz = ici ? ici.z : l[3]
  atheriaTerrainCharger(server, cx - 36, cz - 36, cx + 36, cz + 36, () => {
    var level = server.overworld(), e = atheriaApEtat(server), s = e[l[0]]
    // un socle déjà posé au niveau du sol reste où il est (sauf si l'opérateur en désigne un autre endroit)
    if (!ici && s.socle && level.isLoaded(TERRAIN.BP.containing(s.socle.x, s.socle.y, s.socle.z)) && atheriaSolBas(level, s.socle.x, s.socle.y, s.socle.z)) {
      atheriaApEntretien(server, l, s)
      console.info('[Atheria avant-postes] socle de ' + l[1] + ' conservé en ' + s.socle.x + ' ' + s.socle.y + ' ' + s.socle.z)
      return
    }
    // données du serveur remises à neuf (jour 1) : le socle resté sur la carte est repris, caisse vidée, au lieu d'en poser un second à côté
    var debout = !ici && !s.socle ? atheriaApSocleDebout(level, cx, cz, 36) : null
    if (debout) {
      s.socle = debout
      var reste = atheriaApCaisse(server, s)
      if (reste) { reste.clearContent(); reste.setChanged() }   // sans setChanged, le tronçon n'est pas réenregistré et le contenu revient
      delete AP_ANNEAUX[l[0]]
      atheriaApEntretien(server, l, s)
      atheriaApEcrire(server, e)
      console.info('[Atheria avant-postes] socle de ' + l[1] + ' retrouvé en ' + debout.x + ' ' + debout.y + ' ' + debout.z + ' (caisse vidée)')
      return
    }
    var pt = atheriaSolPlatProche(level, cx, cz, 2, 16) || atheriaSolPlatProche(level, cx, cz, 1, 16) || atheriaSolPlatProche(level, cx, cz, 1, 30)
    if (!pt) { console.warn('[Atheria avant-postes] aucun sol plat pour ' + l[1] + ' vers ' + cx + ', ' + cz); return }
    if (s.socle && (s.socle.x != pt.x || s.socle.y != pt.y || s.socle.z != pt.z) && level.isLoaded(TERRAIN.BP.containing(s.socle.x, s.socle.y, s.socle.z))) {
      // le socle déménage : les bons de l'ancienne caisse suivent (ils seront remis dans la nouvelle)
      var vieille = atheriaApCaisse(server, s)
      if (vieille) { s.du = (s.du || 0) + atheriaApCaisseCompter(vieille, 'atheria:bon_caf'); vieille.clearContent() }
      atheriaApRetirerSocle(server, s.socle)
    }
    s.socle = pt
    delete AP_ANNEAUX[l[0]]
    atheriaApEntretien(server, l, s)
    atheriaApEcrire(server, e)
    console.info('[Atheria avant-postes] socle de ' + l[1] + ' en ' + pt.x + ' ' + pt.y + ' ' + pt.z)
  })
}

function atheriaApSurSocle(e, x, y, z) {
  for (var i = 0; i < AP.lieux.length; i++) {
    var so = e[AP.lieux[i][0]].socle
    if (!so) continue
    if (Math.abs(x - so.x) <= 1 && Math.abs(z - so.z) <= 1 && y >= so.y && y <= so.y + 2) return AP.lieux[i]
  }
  return null
}

// la colonne au-dessus du socle (le faisceau s'éteint dès qu'un bloc plein le coiffe)
function atheriaApAuDessus(e, x, y, z) {
  for (var i = 0; i < AP.lieux.length; i++) {
    var so = e[AP.lieux[i][0]].socle
    if (so && Math.abs(x - so.x) <= 1 && Math.abs(z - so.z) <= 1 && y > so.y + 2) return AP.lieux[i]
  }
  return null
}

function atheriaApCaisse(server, s) {
  if (!s.socle) return null
  var level = server.overworld(), pos = TERRAIN.BP.containing(s.socle.x + 1, s.socle.y + 1, s.socle.z + 1)
  if (!level.isLoaded(pos)) return null
  var be = level.getBlockEntity(pos)
  return be && be.getContainerSize ? be : null
}

function atheriaApCaisseCompter(be, id) {
  var n = 0
  for (var i = 0; i < be.getContainerSize(); i++) { var st = be.getItem(i); if (!st.isEmpty() && String(st.id) == id) n += st.count }
  return n
}

// ajoute n objets dans la caisse, en complétant les piles ; renvoie ce qui a été mis
function atheriaApCaisseAjouter(be, id, n) {
  var mis = 0
  for (var i = 0; i < be.getContainerSize() && mis < n; i++) {
    var st = be.getItem(i)
    if (!st.isEmpty() && String(st.id) == id && st.count < st.getMaxStackSize()) { var k = Math.min(n - mis, st.getMaxStackSize() - st.count); st.grow(k); mis += k }
  }
  for (var j = 0; j < be.getContainerSize() && mis < n; j++) {
    if (!be.getItem(j).isEmpty()) continue
    var neuf = Item.of(id, Math.min(64, n - mis))
    be.setItem(j, neuf); mis += neuf.count
  }
  be.setChanged()
  return mis
}

// Ce qui est dû à la caisse y entre dès que quelqu'un s'approche (le tronçon est alors chargé) : rien à charger de force,
// rien de perdu si le serveur redémarre entre-temps.
function atheriaApLivrer(server, l, s) {
  var be = atheriaApCaisse(server, s)
  if (!be) return
  var deja = atheriaApCaisseCompter(be, 'atheria:bon_caf')
  if (s.du > 0) {
    var gain = Math.min(s.du, AP.caisseMax - deja)
    if (gain > 0) {
      gain = atheriaApCaisseAjouter(be, 'atheria:bon_caf', gain)
      deja += gain
      var temoin = s.tenu ? server.players.filter(q => atheriaAlliance(q).id == s.tenu)[0] : null
      if (temoin && typeof atheriaEcoNoter === 'function') atheriaEcoNoter(temoin, 'avantpostes', gain)
    }
    s.du = 0
  }
  var av = AP.avantages[l[4]]
  s.lots = atheriaApLots(be, s, av)
  while (s.duProd > 0 && s.lots < av.stock) {
    s.duProd--; s.lots++
    if (av.objet) atheriaApCaisseAjouter(be, av.objet, 1)
    if (av.table) server.runCommandSilent('loot insert ' + (s.socle.x + 1) + ' ' + (s.socle.y + 1) + ' ' + (s.socle.z + 1) + ' loot ' + av.table)
  }
  s.duProd = 0   // caisse pleine : le surplus est perdu
  s.caisse = deja
}

// livraisons encore dans la caisse : les bidons se comptent ; un lot de butin, au plus une par pile restante (la vider, même
// en laissant 1 objet, rouvre la place, et y jeter de la terre ne bloque rien)
function atheriaApLots(be, s, av) {
  if (av.objet) return atheriaApCaisseCompter(be, av.objet)
  var piles = 0
  for (var i = 0; i < be.getContainerSize(); i++) { var st = be.getItem(i); if (!st.isEmpty() && String(st.id) != 'atheria:bon_caf') piles++ }
  return Math.min(s.lots, piles)
}

// membres d'une alliance (équipe FTB) : tous, connectés ou non ; un joueur seul compte pour 1
function atheriaApUuids(allianceId) {
  var ids = [allianceId]
  try {
    var api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api()
    var t = api.getManager().getTeamByID(Java.loadClass('java.util.UUID').fromString(allianceId))
    if (t.isPresent()) { ids = []; t.get().getMembers().forEach(u => { ids.push(String(u)) }) }
  } catch (x) { }
  return ids
}

function atheriaApMembres(allianceId) { return Math.max(1, atheriaApUuids(allianceId).length) }

// ceux qui étaient connectés dans les dernières heures (AP.actifHeures)
function atheriaApActifs(e, allianceId) {
  var n = 0
  atheriaApUuids(allianceId).forEach(u => { if (e.vus[u] && Date.now() - e.vus[u] < AP.actifHeures * 3600 * 1000) n++ })
  return n
}

// combien de temps cette alliance doit encore attendre pour reprendre un avant-poste qu'elle a rendu (ms, 0 : rien)
function atheriaApReprise(s, allianceId) {
  return s.rendus && s.rendus[allianceId] ? Math.max(0, s.rendus[allianceId] + AP.repriseHeures * 3600 * 1000 - Date.now()) : 0
}

// seuls le chef et les officiers rendent un avant-poste (un joueur seul décide pour lui)
function atheriaApPeutRendre(p) {
  try {
    var t = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api().getManager().getTeamForPlayerID(p.uuid)
    return !t.isPresent() || t.get().isPlayerTeam() || t.get().getRankForPlayer(p.uuid).isOfficerOrBetter()
  } catch (x) { return false }
}

function atheriaApRendre(p, cle) {
  var server = p.server, e = atheriaApEtat(server), a = atheriaAlliance(p), l = AP.lieux.filter(x => x[0] == cle)[0]
  var non = t => { atheriaHudActionDemandee(p, 'minecraft:white_banner', t, 'rouge'); return 0 }
  if (!l) return non('Lieux : ' + AP.lieux.map(x => x[0]).join(', ') + '.')
  if (e[cle].tenu != a.id) return non('Ton alliance ne tient pas cet avant-poste.')
  if (!atheriaApPeutRendre(p)) return non('Seuls le chef et les officiers de l\'alliance peuvent rendre un avant-poste.')
  var s = e[cle]
  if (s.prise && s.avance > 0) return non('On vous le prend en ce moment. Impossible de le rendre pendant une attaque.')
  s.tenu = null; s.nom = null; s.aRefaire = true
  if (!s.rendus) s.rendus = {}
  s.rendus[a.id] = Date.now()
  atheriaApEcrire(server, e)
  atheriaHudRadioTous(server, 'avantpostes', 'rend ' + atheriaApNom(l) + '. Il est libre.', a.nom)
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:white_banner', a.nom + ' a rendu ' + atheriaApNom(l) + '.', 'bleu')
  return atheriaApMontrer(p)
}

function atheriaApConnecte(server, allianceId) {
  return server.players.some(q => atheriaAlliance(q).id == allianceId)
}

function atheriaApLiveEnCours(server) {
  return typeof atheriaLiveEtat === 'function' && !!atheriaLiveEtat(server)
}

// l'alliance de p tient-elle l'avant-poste qui donne cet avantage ? (atheria_largages.js : radio)
function atheriaApAvantage(p, avantage) {
  var e = atheriaApEtat(p.server), a = atheriaAlliance(p)
  return AP.lieux.some(l => l[4] == avantage && e[l[0]].tenu == a.id)
}

// Un tenant qui n'existe plus tel quel : joueur seul entré dans une alliance (elle hérite, s'il lui reste de la place),
// alliance dissoute (l'avant-poste redevient libre). Sans cela il resterait imprenable 24 h, « personne pour le défendre ».
function atheriaApTenants(server, e) {
  var api, change = false
  try { api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api() } catch (x) { return false }
  if (!api.isManagerLoaded()) return false
  var UUID = Java.loadClass('java.util.UUID')
  AP.lieux.forEach(l => {
    var s = e[l[0]]
    if (!s.tenu) return
    try {
      var id = UUID.fromString(s.tenu), t = api.getManager().getTeamByID(id)
      if (t.isPresent() && !t.get().isPlayerTeam()) return           // une vraie alliance, toujours là
      var perso = api.getManager().getTeamForPlayerID(id)            // l'identifiant est celui d'un joueur seul ?
      if (perso.isPresent() && perso.get().isPlayerTeam()) return    // toujours seul
      if (perso.isPresent()) {
        var eq = perso.get(), nid = String(eq.getId())
        if (atheriaApTenus(e, nid) < AP.maxParAlliance) { s.tenu = nid; s.nom = String(eq.getName().getString()); s.aRefaire = true; change = true; return }
      }
      atheriaHudRadioTous(server, 'avantpostes', 'Plus personne ne tient ' + atheriaApNom(l) + '. Il est libre.')
      s.tenu = null; s.nom = null; s.aRefaire = true; change = true
    } catch (x) { }
  })
  return change
}

// le cercle de la zone au sol, à la couleur du tenant (blanc : libre, rouge : disputé), pour ceux qui sont à portée de vue
function atheriaApAnneau(server, l, s, couleur) {
  var c = atheriaApCentre(l, s), level = server.overworld(), pts = AP_ANNEAUX[l[0]]
  if (!pts) {
    // le cercle suit le sol à la hauteur du socle : sous un auvent ou un arbre, la carte des hauteurs donnerait le toit
    var yRef = s && s.socle ? s.socle.y + 1 : level.getHeight(TERRAIN.HM.MOTION_BLOCKING_NO_LEAVES, Math.floor(c[0]), Math.floor(c[1]))
    pts = []
    for (var k = 0; k < 72; k++) {
      var a = k * Math.PI / 36, x = c[0] + 0.5 + Math.cos(a) * AP.rayon, z = c[1] + 0.5 + Math.sin(a) * AP.rayon
      if (!level.isLoaded(TERRAIN.BP.containing(x, 64, z))) return
      var y = atheriaSolAHauteur(level, Math.floor(x), yRef, Math.floor(z), 8, 3)
      if (y != -9999) pts.push([x.toFixed(1), y + 0.4, z.toFixed(1)])
    }
    AP_ANNEAUX[l[0]] = pts
  }
  // « force » : le cercle se voit aussi avec les particules réglées au minimum ; envoyé seulement aux joueurs proches
  var teinte = atheriaRvbPoussiere(couleur), qui = ' force @a[x=' + Math.floor(c[0]) + ',y=' + (s && s.socle ? s.socle.y : 64) + ',z=' + Math.floor(c[1]) + ',distance=..80]'
  pts.forEach(p => server.runCommandSilent('particle minecraft:dust{color:' + teinte + ',scale:3} ' + p[0] + ' ' + p[1] + ' ' + p[2] + ' 0.25 0.1 0.25 0 2' + qui))
}

function atheriaApCouleur(server, s) {
  return s.tenu && typeof atheriaAllianceCouleur === 'function' ? atheriaAllianceCouleur(server, s.tenu).rvb : 0xE8E4D8
}

// prévient l'alliance qui tient le lieu qu'on est en train de le lui prendre
function atheriaApAlerter(server, l, s, attaquant) {
  var now = Date.now()
  if (s.alerte && now - s.alerte < AP.alerteMs) return
  s.alerte = now
  server.players.forEach(q => {
    if (atheriaAlliance(q).id != s.tenu) return
    atheriaHudBanniere(q, 'danger', 'Avant-poste attaqué', l[1], attaquant.nom + ' est en train de le prendre. Vous avez 3 minutes pour y être : une seule présence bloque la prise.')
    atheriaHudRadio(q, 'avantpostes', 'attaque ' + atheriaApNom(l) + '. 3 minutes pour le défendre.', attaquant.nom)
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 11) return
  var e = atheriaApEtat(server), change = false, now = Date.now()
  var joueurs = server.players.filter(p => atheriaJoueurDebout(p))
  if (server.tickCount % 1200 == 11) {
    if (atheriaApTenants(server, e)) change = true
    Object.keys(e.vus).forEach(u => { if (now - e.vus[u] > AP.actifHeures * 3600 * 1000) delete e.vus[u] })
    server.players.forEach(p => { e.vus[String(p.uuid)] = now })
    change = true
  }
  AP.lieux.forEach(l => {
    var s = e[l[0]], c = atheriaApCentre(l, s)
    var dedans = [], proches = false
    joueurs.forEach(p => {
      var dx = p.x - c[0], dz = p.z - c[1], d2 = dx * dx + dz * dz
      if (d2 <= 72 * 72) proches = true
      if (s.socle && d2 <= 120 * 120 && typeof atheriaDidaPlus === 'function') atheriaDidaPlus(p, 'avantposte')
      if (d2 <= AP.rayon * AP.rayon) dedans.push(p)
    })
    // socle : remis d'aplomb quand on s'en approche (verre à refaire, bloc manquant), caisse servie
    if (s.socle && server.tickCount % 100 == 11 && (proches || s.aRefaire)) {
      if (s.aRefaire || server.tickCount % 1200 == 11) { if (atheriaApEntretien(server, l, s)) change = true }
      if (s.du > 0 || s.duProd > 0 || proches) { var avant = s.caisse + ' ' + s.lots; atheriaApLivrer(server, l, s); if (s.caisse + ' ' + s.lots != avant) change = true }
    }
    var presents = atheriaPresences(dedans), ids = Object.keys(presents), n = ids.length
    if (s.tenu && presents[s.tenu]) { s.vu = now; change = true }
    // abandon : personne de l'alliance n'est passé depuis 24 h
    if (s.tenu && now - s.vu > AP.abandonHeures * 3600 * 1000) {
      atheriaHudRadioTous(server, 'avantpostes', 'Plus personne ne tient ' + atheriaApNom(l) + '. Il est libre.')
      s.tenu = null; s.nom = null; s.aRefaire = true; change = true
    }
    var dispute = n > 1 || (n == 1 && s.tenu && ids[0] != s.tenu && s.avance > 0)
    if (proches && server.tickCount % 20 == 11) atheriaApAnneau(server, l, s, dispute ? 0xC0271D : atheriaApCouleur(server, s))
    if (n == 0) {
      server.runCommandSilent('bossbar set atheria:ap_' + l[0] + ' players')
      if (s.avance > 0) { s.avance = Math.max(0, s.avance - 2); change = true }
      if (s.avance == 0 && s.prise) { s.prise = null; change = true }
      return
    }
    if (n > 1) {
      atheriaApBarre(server, l, s, 'contesté', 'red', s.avance)
      return
    }
    var a = presents[ids[0]].a
    if (a.id == s.tenu) {
      if (s.avance > 0) { s.avance = Math.max(0, s.avance - 6); change = true; atheriaApBarre(server, l, s, 'vous reprenez la main', 'green', AP.dureePrise - s.avance); return }
      if (s.prise) { s.prise = null; change = true }
      atheriaApBarre(server, l, s, 'tenu par ' + s.nom, 'green', AP.dureePrise)
      return
    }
    if (atheriaApTenus(e, a.id) >= AP.maxParAlliance) {
      atheriaApBarre(server, l, s, 'ton alliance en tient déjà ' + AP.maxParAlliance + ', rendez-en un pour le prendre', 'white', 0)
      return
    }
    var attente = atheriaApReprise(s, a.id)
    if (attente > 0) {
      atheriaApBarre(server, l, s, 'ton alliance l\'a rendu, reprise possible dans ' + atheriaPvpDuree(Math.ceil(attente / 60000)), 'white', 0)
      return
    }
    // 25/12 : une prise déjà commencée va au bout même si les défenseurs, prévenus, se déconnectent tous (ils gelaient
    // la prise en quittant le jeu). Aucune prise ne commence contre une alliance absente : ça ne change pas.
    if (s.tenu && !(s.prise == a.id && s.avance > 0) && !atheriaApConnecte(server, s.tenu) && !atheriaApLiveEnCours(server)) {
      atheriaApBarre(server, l, s, 'personne de ' + s.nom + ' n\'est connecté pour le défendre', 'white', 0)
      return
    }
    if (s.prise != a.id) { s.prise = a.id; s.avance = 0 }
    if (s.avance == 0 && s.tenu) atheriaApAlerter(server, l, s, a)
    s.avance += 1
    change = true
    atheriaApBarre(server, l, s, 'prise par ' + a.nom + (s.tenu ? ' (tenu par ' + s.nom + ')' : ''), 'yellow', s.avance)
    if (s.avance >= AP.dureePrise) {
      var ancien = s.nom, ancienId = s.tenu
      s.tenu = a.id; s.nom = a.nom; s.vu = now; s.prise = null; s.avance = 0; s.alerte = 0; s.aRefaire = true
      dedans.forEach(q => {
        routeXp(q, 60)
        if (typeof atheriaHonneur === 'function') atheriaHonneur(q, 'avantpostes', 1, 'ap:' + l[0])
      })
      atheriaHudRadioTous(server, 'avantpostes', 'tient maintenant ' + atheriaApNom(l) + (ancien ? ', pris à ' + ancien : '') + '.', a.nom)
      // prime de prise : la caisse se remplit tout de suite (une fois par alliance, par lieu et par 6 h)
      if (!s.primes) s.primes = {}
      var prime = false
      // au plus 2 primes toutes les 6 h par alliance, tous lieux confondus : rendre et prendre à la chaîne ne rapporte rien
      var recentes = AP.lieux.filter(x => { var pr = e[x[0]].primes; return pr && now - (pr[a.id] || 0) < AP.primePriseHeures * 3600 * 1000 }).length
      if ((!s.primes[a.id] || now - s.primes[a.id] >= AP.primePriseHeures * 3600 * 1000) && recentes < AP.maxParAlliance) {
        s.primes[a.id] = now
        prime = true
        s.du = Math.min(AP.caisseMax, (s.du || 0) + Math.max(AP.primeBonsMin, AP.gainHeure * atheriaApActifs(e, a.id)))
        if (AP.avantages[l[4]].heures) s.duProd = Math.min(AP.avantages[l[4]].stock, (s.duProd || 0) + 1)
      }
      atheriaApEntretien(server, l, s)
      if (typeof atheriaRenommee === 'function') atheriaRenommee(server, a.id, a.nom, 'avantposte_pris')
      if (ancienId && typeof atheriaRenDeclarerRivalite === 'function' && atheriaAllianceGroupe(ancienId) && atheriaAllianceGroupe(a.id)) atheriaRenDeclarerRivalite(server, a, { id: ancienId, nom: ancien }, atheriaApNom(l) + ' pris')
      server.players.forEach(q => {
        var aq = atheriaAlliance(q).id
        if (aq == a.id) atheriaHudBanniere(q, 'fin', 'Avant-poste pris', l[1], 'Votre faisceau est allumé. Avantage : ' + AP.avantages[l[4]].texte + '. ' + (prime ? 'La prime de prise est déjà dans la caisse au pied du faisceau ; les gains suivants y arrivent chaque heure.' : 'Les gains vont dans la caisse au pied du faisceau.'))
        else if (ancienId && aq == ancienId) atheriaHudBanniere(q, 'danger', 'Avant-poste perdu', l[1], a.nom + ' vous l\'a pris. Il se reprend de la même façon : 3 minutes sur place.')
      })
      if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:white_banner', a.nom + ' a pris ' + atheriaApNom(l) + (ancien ? ' à ' + ancien : '') + '.', 'bleu')
      server.runCommandSilent('playsound minecraft:event.raid.horn hostile @a[x=' + c[0] + ',y=64,z=' + c[1] + ',distance=..200] ' + c[0] + ' 80 ' + c[1] + ' 800 1.2')   // corne : Minecraft la joue à 1 % de sa force, 50 = à moitié
      if (s.socle) {
        var rvb = atheriaApCouleur(server, s)
        server.runCommandSilent('summon minecraft:firework_rocket ' + (s.socle.x + 0.5) + ' ' + (s.socle.y + 12) + ' ' + (s.socle.z + 0.5) + ' {LifeTime:25,FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:2,explosions:[{shape:"large_ball",colors:[I;' + rvb + '],fade_colors:[I;16777215],has_trail:1b,has_twinkle:1b}]}}}}')
      }
      atheriaApBarre(server, l, s, 'tenu par ' + a.nom, 'green', AP.dureePrise)
      try { atheriaApLivrer(server, l, s) } catch (x) { console.warn('[Atheria avant-postes] prime ' + x) }
      // tout le serveur le sait (bêta 20/12 : « les avant-postes capturés doivent notifier le serveur ») : bannière pour ceux
      // qui ne sont ni de l'alliance qui le prend ni de celle qui le perd (elles ont la leur), et Discord
      server.players.forEach(q => {
        var aq = atheriaAlliance(q).id
        if (aq != a.id && aq != ancienId) atheriaHudBanniere(q, 'info', 'Avant-poste pris', l[1], a.nom + ' tient maintenant ' + atheriaApNom(l) + (ancien ? ', pris à ' + ancien : '') + '. Son faisceau est à leurs couleurs sur la carte.')
      })
      if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.breve(a.nom + ' tient maintenant ' + atheriaApNom(l) + (ancien ? ', pris à ' + ancien : '') + '.'))
    }
  })
  if (change) atheriaApEcrire(server, e)

  // revenus : une fois par heure (temps réel), dus à la caisse de chaque avant-poste tenu
  if (server.tickCount % 1200 != 11) return
  var dernier = server.persistentData.getLong('atheria_ap_paye')
  if (dernier && now - dernier < 3600 * 1000) return
  server.persistentData.putLong('atheria_ap_paye', now)
  AP.lieux.forEach(l => {
    var s = e[l[0]]
    if (!s.tenu) return
    // la renommée de l'heure tenue ne se gagne pas en dormant : il faut un membre connecté
    if (typeof atheriaRenommee === 'function' && atheriaApConnecte(server, s.tenu)) atheriaRenommee(server, s.tenu, s.nom, 'avantposte_heure')
    var av = AP.avantages[l[4]], actifs = atheriaApActifs(e, s.tenu)
    // personne depuis 2 h : aucun gain, et le compte à rebours de la livraison attend aussi
    if (actifs == 0) { if (s.prod) s.prod = Math.min(now, s.prod + 3600 * 1000); return }
    var avant = Math.min(AP.caisseMax, s.caisse + s.du)
    s.du = Math.min(AP.caisseMax, s.du + AP.gainHeure * actifs)
    if (av.heures && (!s.prod || now - s.prod >= av.heures * 3600 * 1000 - 60000)) { s.prod = now; s.duProd = Math.min(av.stock, s.duProd + 1) }
    var plein = Math.min(AP.caisseMax, s.caisse + s.du)
    if (plein == avant) return   // déjà pleine : dit une seule fois
    server.players.forEach(q => { if (atheriaAlliance(q).id == s.tenu) atheriaHudRadio(q, 'avantpostes', 'La caisse de ' + l[1] + (plein < AP.caisseMax ? ' se remplit : ' + plein + ' bons. Passez la vider avant qu\'on la pille.' : ' est pleine : ' + plein + ' bons. Rien de plus n\'y entre, passez la vider.')) })
  })
  atheriaApEcrire(server, e)
})

// le socle ne se casse pas et ne saute pas (la caisse s'ouvre, elle ne se casse pas)
BlockEvents.broken(event => {
  var b = event.block
  if (event.player && event.player.isCreative()) return
  if (String(b.level.dimension) != 'minecraft:overworld') return
  if (atheriaApSurSocle(atheriaApEtat(event.server), b.x, b.y, b.z)) event.cancel()
})

// rien ne se pose sur le socle ni au-dessus du faisceau (un bloc plein l'éteindrait)
BlockEvents.placed(event => {
  var b = event.block, p = event.player
  if (p && p.isCreative()) return
  if (String(b.level.dimension) != 'minecraft:overworld') return
  var e = atheriaApEtat(event.server)
  if (!atheriaApSurSocle(e, b.x, b.y, b.z) && !atheriaApAuDessus(e, b.x, b.y, b.z)) return
  if (p) atheriaHudAction(p, 'minecraft:beacon', 'Rien ne se pose sur le faisceau d\'un avant-poste.', 'rouge')
  // le bloc refusé reste dans le sac, mais le jeu du joueur l'avait déjà retiré de sa main (Mika 6/12, atheria_protection.js)
  if (p && typeof atheriaProtectionResync === 'function') atheriaProtectionResync(p)
  event.cancel()
})

// caisse ouverte vide : dire pourquoi et quand elle se remplit (Mika 27/12 : « aucun stuff n'apparaissait à l'intérieur du coffre »).
// Les monstres volaient aussi dedans, un objet toutes les 8 secondes : coupé dans config/improvedmobs/common.toml (STEAL).
function atheriaApPourquoiVide(p, l, s) {
  if (!s.tenu) return 'Caisse vide : l\'avant-poste est libre. Reste 3 minutes dans le cercle pour le prendre et la remplir.'
  if (s.tenu != atheriaAlliance(p).id) return 'Caisse vide. Elle se remplit pour ' + s.nom + ', qui tient l\'avant-poste.'
  var now = Date.now(), av = AP.avantages[l[4]], min = t => atheriaPvpDuree(Math.max(1, Math.ceil((t - now) / 60000)))
  return 'Caisse vide pour l\'instant. Bons dans ' + min(p.server.persistentData.getLong('atheria_ap_paye') + 3600 * 1000) +
    (av.heures && s.prod ? ', ' + av.court.toLowerCase() + ' dans ' + min(s.prod + av.heures * 3600 * 1000) : '') + '.'
}
BlockEvents.rightClicked('minecraft:barrel', event => {
  var b = event.block, p = event.player
  if (!p || String(b.level.dimension) != 'minecraft:overworld') return
  var e = atheriaApEtat(event.server), l = atheriaApSurSocle(e, b.x, b.y, b.z)
  if (!l) return
  var be = atheriaApCaisse(event.server, e[l[0]])
  if (be && be.isEmpty()) atheriaHudActionDemandee(p, 'minecraft:barrel', atheriaApPourquoiVide(p, l, e[l[0]]), 'ambre')
})

// la balise ne s'ouvre pas (on ne règle pas ses effets)
BlockEvents.rightClicked('minecraft:beacon', event => {
  var b = event.block
  if (event.player && event.player.isCreative()) return
  if (atheriaApSurSocle(atheriaApEtat(event.server), b.x, b.y, b.z)) event.cancel()
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.bus.api.EventPriority').LOWEST, 'net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', event => {
  try {
    var level = event.getLevel()
    if (level.isClientSide() || String(level.dimension) != 'minecraft:overworld') return   // dimension() n'existe pas ici : l'erreur était avalée, les socles sautaient
    var e = atheriaApEtat(level.getServer()), liste = event.getAffectedBlocks(), garder = [], n = 0
    if (liste.isEmpty()) return
    var p0 = liste.get(0), x0 = p0.getX(), z0 = p0.getZ()   // loin de tout socle (l'attaque de Longoni) : rien à lire bloc par bloc
    if (!AP.lieux.some(l => { var so = e[l[0]].socle; return so && Math.abs(so.x - x0) < 64 && Math.abs(so.z - z0) < 64 })) return
    for (var i = 0; i < liste.size(); i++) {
      var bp = liste.get(i)
      if (atheriaApSurSocle(e, bp.getX(), bp.getY(), bp.getZ())) n++
      else garder.push(bp)
    }
    if (n > 0) { liste.clear(); garder.forEach(q => liste.add(q)) }
  } catch (x) { }
})

// pas de piston à portée du socle (16 blocs) : le fer ne se pousse pas hors de la protection
NativeEvents.onEvent('net.neoforged.neoforge.event.level.PistonEvent$Pre', event => {
  try {
    var level = event.getLevel()
    if (level.isClientSide() || !AP_ETAT) return
    var pos = event.getPos()
    for (var i = 0; i < AP.lieux.length; i++) {
      var so = AP_ETAT[AP.lieux[i][0]].socle
      if (so && Math.abs(pos.getX() - so.x) <= 16 && Math.abs(pos.getZ() - so.z) <= 16 && Math.abs(pos.getY() - so.y) <= 16) { event.setCanceled(true); return }
    }
  } catch (x) { }
})

// les socles sont posés au premier démarrage (et reposés par /avantpostes poser)
ServerEvents.loaded(event => {
  var server = event.server
  AP_ETAT = null
  server.scheduleInTicks(200, () => {
    var e = atheriaApEtat(server)
    AP.lieux.forEach((l, i) => { if (!e[l[0]].socle) server.scheduleInTicks(i * 100, () => atheriaApPoser(server, l, null)); else e[l[0]].aRefaire = true })
  })
})

// voyage vers Sada (avantage « port ») : depuis l'enceinte de Longoni, 10 s sans bouger, pas en combat
function atheriaApVoyagePossible(p) {
  var l = AP.lieux.filter(x => x[4] == 'port')[0]
  if (!atheriaApAvantage(p, 'port')) return 'Ton alliance doit tenir ' + l[1] + ' pour y voyager.'
  var zs = typeof atheriaZoneSure === 'function' ? atheriaZoneSure(p.level, p.x, p.z) : null
  if (!zs || String(zs.nom) != 'longoni') return 'Le voyage part du district de Longoni.'
  if (typeof atheriaCombatDernierCoup === 'function' && Date.now() - atheriaCombatDernierCoup(String(p.username))[0] < AP.voyage.combat * 1000) return 'Pas de voyage en plein combat.'
  if (atheriaCompter(p, 'atheria:bon_caf') < AP.voyage.prix) return 'Le passeur demande ' + AP.voyage.prix + ' bons.'
  return ''
}

function atheriaApVoyage(p) {
  var server = p.server, l = AP.lieux.filter(x => x[4] == 'port')[0]
  var refus = atheriaApVoyagePossible(p)
  if (refus) return atheriaHudActionDemandee(p, 'minecraft:oak_boat', refus, 'rouge')
  var k = String(p.uuid), x0 = p.x, z0 = p.z, depart = Date.now()
  if (AP_VOYAGES[k] && depart - AP_VOYAGES[k] < (AP.voyage.attente + 5) * 1000) return
  AP_VOYAGES[k] = depart
  var s0 = atheriaApEtat(server)[l[0]], c = atheriaApCentre(l, s0)
  // le tronçon d'arrivée est chargé pendant l'attente, pour y trouver un vrai sol
  server.runCommandSilent('forceload add ' + (c[0] - 24) + ' ' + (c[1] - 24) + ' ' + (c[0] + 24) + ' ' + (c[1] + 24))
  var finir = () => { if (AP_VOYAGES[k] == depart) delete AP_VOYAGES[k]; server.scheduleInTicks(100, () => server.runCommandSilent('forceload remove ' + (c[0] - 24) + ' ' + (c[1] - 24) + ' ' + (c[0] + 24) + ' ' + (c[1] + 24))) }
  for (var t = 0; t <= AP.voyage.attente; t++) {
    (function (t) {
      server.scheduleInTicks(t * 20, () => {
        if (AP_VOYAGES[k] != depart) return
        var q = server.getPlayerList().getPlayer(p.uuid)
        if (!q || !q.isAlive() || Math.abs(q.x - x0) > 0.7 || Math.abs(q.z - z0) > 0.7) { finir(); if (q) atheriaHudAction(q, 'minecraft:oak_boat', 'Voyage annulé : il fallait rester sur place.', 'rouge'); return }
        if (t < AP.voyage.attente) return atheriaHudAction(q, 'minecraft:oak_boat', 'Le passeur prépare la barque pour ' + l[1] + '…', 'ambre', t / AP.voyage.attente)
        finir()
        var refus2 = atheriaApVoyagePossible(q)
        if (refus2) return atheriaHudAction(q, 'minecraft:oak_boat', refus2, 'rouge')
        var s = atheriaApEtat(server)[l[0]], level = server.overworld()
        var pt = atheriaSolPlatProche(level, c[0] + 4, c[1], 0, 6)
        // à défaut de sol franc à côté : sur le coin du socle, toujours libre
        if (!pt && s.socle) pt = { x: s.socle.x - 1, y: s.socle.y + 1, z: s.socle.z - 1 }
        if (!pt) return atheriaHudAction(q, 'minecraft:oak_boat', 'Le passeur ne trouve pas où accoster. Réessaie plus tard.', 'rouge')
        if (atheriaRetirer(q, 'atheria:bon_caf', AP.voyage.prix) !== AP.voyage.prix) return
        if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(q, 'voyage_sada', -AP.voyage.prix)
        if (q.isPassenger()) { if (typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(q); if (q.isPassenger()) q.stopRiding() }
        q.teleportTo(pt.x + 0.5, pt.y, pt.z + 0.5)
        atheriaHudBanniere(q, 'info', 'Voyage', l[1], 'Le passeur te dépose au port. Le retour se fait à pied ou en véhicule.')
      })
    })(t)
  }
}

// la carte des avant-postes (mod atheria_hud) : chaque lieu, qui le tient, son avantage, sa caisse, s'il est attaqué
function atheriaApMontrer(p) {
  var server = p.server, e = atheriaApEtat(server), a = atheriaAlliance(p), now = Date.now(), peut = atheriaApPeutRendre(p)
  atheriaHud(p, { t: 'ecran', genre: 'avantpostes', json: JSON.stringify({
    lieux: AP.lieux.map(l => {
      var s = e[l[0]], c = atheriaApCentre(l, s), mien = s.tenu == a.id
      return [l[1], c[0], c[1], mien ? 'toi' : s.tenu ? 'autre' : 'libre', s.nom || '',
        s.tenu ? Math.max(0, AP.abandonHeures * 3600 * 1000 - (now - s.vu)) : 0, s.prise ? Math.round(100 * s.avance / AP.dureePrise) : 0,
        AP.avantages[l[4]].court, mien ? Math.min(AP.caisseMax, s.caisse + s.du) : -1, s.prise && s.avance > 0 ? 1 : 0,
        atheriaApCouleur(server, s), s.tenu && !mien && !atheriaApConnecte(server, s.tenu) && !atheriaApLiveEnCours(server) ? 1 : 0, l[4],
        l[0], mien && peut ? 1 : 0, mien && AP.avantages[l[4]].stock ? Math.min(AP.avantages[l[4]].stock, s.lots + s.duProd) : 0, AP.avantages[l[4]].stock || 0, s.tenu ? 0 : atheriaApReprise(s, a.id)]
    }),
    alliance: a.nom, x: p.x, z: p.z, gain: AP.gainHeure, duree: AP.dureePrise, abandon: AP.abandonHeures, max: AP.maxParAlliance, caisseMax: AP.caisseMax, reprise: AP.repriseHeures,
    tenus: atheriaApTenus(e, a.id), voyage: atheriaApAvantage(p, 'port') ? (atheriaApVoyagePossible(p) || 'ok') : '', prixVoyage: AP.voyage.prix
  }) })
  return 1
}

// Ce que la carte et la boussole montrent à ce joueur (atheria_balises.js) : [genre, nom, x, z, couleur, flou]
function atheriaApBalises(p) {
  var server = p.server, e = atheriaApEtat(server), a = atheriaAlliance(p), l = []
  AP.lieux.forEach(li => {
    var s = e[li[0]], c = atheriaApCentre(li, s), court = li[0] == 'total' ? 'Station Total' : li[1]
    if (s.tenu == a.id && s.prise && s.avance > 0) l.push(['attaque', court + ' attaqué', c[0], c[1], 0xC0271D, 0])
    else l.push(['avantposte', court + (s.tenu ? ' · ' + s.nom : ''), c[0], c[1], atheriaApCouleur(server, s), 0])
  })
  return l
}

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('avantpostes')
    .then(C.literal('voyage').executes(ctx => { var p = ctx.source.player; if (p) atheriaApVoyage(p); return 1 }))
    .then(C.literal('rendre').then(C.argument('cle', A.STRING.create(event)).executes(ctx => {
      var p = ctx.source.player
      return p ? atheriaApRendre(p, String(A.STRING.getResult(ctx, 'cle'))) : 0
    })))
    .then(C.literal('poser').requires(s => s.hasPermission(2))
      .executes(ctx => {
        var server = ctx.source.server
        AP.lieux.forEach((l, i) => server.scheduleInTicks(i * 100, () => atheriaApPoser(server, l, null)))
        return 1
      })
      .then(C.argument('cle', A.STRING.create(event)).executes(ctx => {
        var p = ctx.source.player, cle = String(A.STRING.getResult(ctx, 'cle')), l = AP.lieux.filter(x => x[0] == cle)[0]
        if (!p || !l) { ctx.source.sendFailure(Text.of('Clé : ' + AP.lieux.map(x => x[0]).join(', '))); return 0 }
        atheriaApPoser(ctx.source.server, l, { x: Math.floor(p.x), z: Math.floor(p.z) })
        return 1
      })))
    .then(C.literal('etat').requires(s => s.hasPermission(2)).executes(ctx => {
      ctx.source.sendSystemMessage(Text.of(JSON.stringify(atheriaApEtat(ctx.source.server))))
      return 1
    }))
    .executes(ctx => {
      var p = ctx.source.player
      return p ? atheriaApMontrer(p) : 0
    }))
})
