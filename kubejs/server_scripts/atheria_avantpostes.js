// Atheria - avant-postes tenus par les alliances (Mika 22/11, idée validée ; refait le 16/12 : « pousser le système à fond
// en s'inspirant des meilleurs » : Far Cry, State of Decay, Rust).
// Cinq lieux de l'île se disputent entre alliances (équipes FTB Teams ; un joueur sans équipe compte comme sa propre alliance) :
//  - rester 3 minutes dans la zone (rayon 24 blocs) sans alliance adverse présente = prise de l'avant-poste ;
//    une barre en haut de l'écran montre la progression ; si une autre alliance entre, la prise est bloquée (« contesté ») ;
//  - ON LE VOIT DE LOIN : un faisceau lumineux monte de chaque avant-poste, blanc s'il est libre, à la couleur de l'alliance
//    qui le tient (atheria_alliance_identite.js). Le socle (balise sur fer) ne se casse pas et ne saute pas.
//  - CHAQUE LIEU A SON AVANTAGE pour l'alliance qui le tient :
//      Total (carburant) : un bidon d'essence toutes les 2 h dans la caisse ;
//      Kawéni (armurerie) : du butin militaire toutes les 3 h dans la caisse ;
//      Dembéni (dispensaire) : du butin d'hôpital toutes les 2 h dans la caisse ;
//      Chirongui (radio) : les largages annoncés au point près, au lieu d'un secteur de 300 blocs (atheria_largages.js) ;
//      Sada (port) : voyage depuis Longoni (/avantpostes voyage, 5 bons, 10 s sans bouger, pas en combat).
//  - LA CAISSE DE L'AVANT-POSTE : les gains (2 bons par heure et par membre de l'alliance, plus l'avantage du lieu)
//    s'accumulent dans un tonneau au pied du faisceau, jusqu'à 30 bons. Il faut venir la vider ; n'importe qui peut la piller ;
//  - PAS DE PRISE HORS LIGNE : un avant-poste dont aucun membre n'est connecté ne peut pas être pris (sauf pendant une
//    soirée live). Il ne se défend pas tout seul pour autant : laissé 24 h (temps réel) sans visite, il redevient libre ;
//  - au plus 2 avant-postes par alliance, pour que les petites alliances aient leur chance.
// /avantpostes : la carte des avant-postes. Op : /avantpostes poser (pose ou repose les faisceaux).
var AP = {
  rayon: 24,
  dureePrise: 180,          // secondes de présence
  gainHeure: 2,
  caisseMax: 30,
  abandonHeures: 24,
  maxParAlliance: 2,
  voyage: { prix: 5, attente: 10, combat: 30 },
  lieux: [
    // [clé, nom, x, z, avantage]
    ['total', 'la station Total de la RN1', 2791, -553, 'carburant'],
    ['kaweni', 'Kaweni', 1503, -2369, 'armurerie'],
    ['dembeni', 'Dembeni', 2047, 255, 'dispensaire'],
    ['chirongui', 'Chirongui', 799, 3775, 'radio'],
    ['sada', 'Sada', -3937, 511, 'port']
  ],
  avantages: {
    carburant: { texte: 'un bidon d\'essence toutes les 2 h dans la caisse', heures: 2, objet: 'atheria:bidon_essence' },
    armurerie: { texte: 'du butin militaire toutes les 3 h dans la caisse', heures: 3, table: 'atheria:chests/militaire' },
    dispensaire: { texte: 'du butin d\'hôpital toutes les 2 h dans la caisse', heures: 2, table: 'atheria:chests/hopital' },
    radio: { texte: 'les largages annoncés au point près' },
    port: { texte: 'le voyage depuis Longoni (/avantpostes voyage)' }
  }
}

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
  var brut = String(server.persistentData.getString('atheria_avantpostes') || '')
  var e = null
  try { e = brut ? JSON.parse(brut) : null } catch (x) { e = null }
  if (!e) e = {}
  AP.lieux.forEach(l => {
    if (!e[l[0]]) e[l[0]] = { tenu: null, nom: null, vu: 0, prise: null, avance: 0 }
    var s = e[l[0]]
    s.avance = s.avance | 0   // Rhino relit les nombres JSON en décimaux : coordonnées de bloc entières
    if (s.socle) s.socle = { x: s.socle.x | 0, y: s.socle.y | 0, z: s.socle.z | 0 }
  })
  return e
}

function atheriaApEcrire(server, e) {
  server.persistentData.putString('atheria_avantpostes', JSON.stringify(e))
}

function atheriaApBarre(server, l, texte, couleur, valeur) {
  var id = 'atheria:ap_' + l[0]
  server.runCommandSilent('bossbar add ' + id + ' ""')
  server.runCommandSilent('bossbar set ' + id + ' max ' + AP.dureePrise)
  server.runCommandSilent('bossbar set ' + id + ' name ' + JSON.stringify({ text: texte }))
  server.runCommandSilent('bossbar set ' + id + ' color ' + couleur)
  server.runCommandSilent('bossbar set ' + id + ' value ' + Math.max(0, Math.min(AP.dureePrise, Math.round(valeur))))
  var r = AP.rayon + 16
  server.runCommandSilent('bossbar set ' + id + ' players @a[x=' + (l[2] - r) + ',y=-64,z=' + (l[3] - r) + ',dx=' + (2 * r) + ',dy=400,dz=' + (2 * r) + ']')
}

function atheriaApTenus(e, allianceId) {
  return AP.lieux.filter(l => e[l[0]].tenu == allianceId).length
}

// ---------------------------------------------------------------- le faisceau et la caisse
// socle : 3 x 3 blocs de fer au sol, une balise au milieu, un verre de la couleur de l'alliance dessus, la caisse sur un coin
function atheriaApSocle(server, e, l, force) {
  var s = e[l[0]]
  if (s.socle && !force) return atheriaApVerre(server, e, l)
  server.runCommandSilent('forceload add ' + l[2] + ' ' + l[3])
  server.scheduleInTicks(60, () => {
    var level = server.overworld(), HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
    var y = s.socle ? s.socle.y : level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, l[2], l[3])
    s.socle = { x: l[2], y: y, z: l[3] }
    server.runCommandSilent('fill ' + (l[2] - 1) + ' ' + y + ' ' + (l[3] - 1) + ' ' + (l[2] + 1) + ' ' + y + ' ' + (l[3] + 1) + ' minecraft:iron_block')
    server.runCommandSilent('setblock ' + l[2] + ' ' + (y + 1) + ' ' + l[3] + ' minecraft:beacon')
    server.runCommandSilent('setblock ' + (l[2] + 1) + ' ' + (y + 1) + ' ' + (l[3] + 1) + ' minecraft:barrel[facing=up] keep')
    server.runCommandSilent('forceload remove ' + l[2] + ' ' + l[3])
    var e2 = atheriaApEtat(server); e2[l[0]].socle = s.socle; atheriaApEcrire(server, e2)
    atheriaApVerre(server, e2, l)
  })
}

function atheriaApVerre(server, e, l) {
  var s = e[l[0]]
  if (!s.socle) return
  var c = s.tenu && typeof atheriaAllianceCouleur === 'function' ? atheriaAllianceCouleur(server, s.tenu).bloc : null
  server.runCommandSilent('setblock ' + l[2] + ' ' + (s.socle.y + 2) + ' ' + l[3] + ' ' + (c ? 'minecraft:' + c + '_stained_glass' : 'minecraft:air'))
}

function atheriaApSurSocle(e, x, y, z) {
  for (var i = 0; i < AP.lieux.length; i++) {
    var so = e[AP.lieux[i][0]].socle
    if (!so) continue
    if (Math.abs(x - so.x) <= 1 && Math.abs(z - so.z) <= 1 && y >= so.y && y <= so.y + 2) return AP.lieux[i]
  }
  return null
}

function atheriaApCaisse(server, s) {
  if (!s.socle) return null
  var be = server.overworld().getBlockEntity(Java.loadClass('net.minecraft.core.BlockPos').containing(s.socle.x + 1, s.socle.y + 1, s.socle.z + 1))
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

// membres d'une alliance (équipe FTB) : tous, connectés ou non ; un joueur seul compte pour 1
function atheriaApMembres(allianceId) {
  try {
    var api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api()
    var t = api.getManager().getTeamByID(Java.loadClass('java.util.UUID').fromString(allianceId))
    if (t.isPresent()) return Math.max(1, t.get().getMembers().size())
  } catch (x) { }
  return 1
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

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 11) return
  var e = atheriaApEtat(server), change = false, now = Date.now()
  var joueurs = server.players.filter(p => !p.isSpectator() && !p.isCreative() && p.isAlive() && String(p.level.dimension) == 'minecraft:overworld')
  AP.lieux.forEach(l => {
    var s = e[l[0]]
    var presents = {}, n = 0
    joueurs.forEach(p => {
      var dx = p.x - l[2], dz = p.z - l[3]
      if (dx * dx + dz * dz > AP.rayon * AP.rayon) return
      var a = atheriaAlliance(p)
      if (!presents[a.id]) { presents[a.id] = a; n++ }
    })
    var ids = Object.keys(presents)
    if (s.tenu && presents[s.tenu]) { s.vu = now; change = true }
    // abandon : personne de l'alliance n'est passé depuis 24 h
    if (s.tenu && now - s.vu > AP.abandonHeures * 3600 * 1000) {
      atheriaHudRadioTous(server, 'avantpostes', 'Plus personne ne tient ' + l[1] + '. L\'avant-poste est libre.')
      s.tenu = null; s.nom = null; change = true
      atheriaApVerre(server, e, l)
    }
    if (n == 0) {
      server.runCommandSilent('bossbar set atheria:ap_' + l[0] + ' players')
      if (s.avance > 0) { s.avance = Math.max(0, s.avance - 2); change = true }
      if (s.avance == 0 && s.prise) { s.prise = null; change = true }
      return
    }
    if (n > 1) {
      atheriaApBarre(server, l, 'Avant-poste : ' + l[1] + ' — contesté', 'red', s.avance)
      return
    }
    var a = presents[ids[0]]
    if (a.id == s.tenu) {
      if (s.avance > 0) { s.avance = 0; s.prise = null; change = true }
      atheriaApBarre(server, l, 'Avant-poste : ' + l[1] + ' — tenu par ' + s.nom, 'green', AP.dureePrise)
      return
    }
    if (atheriaApTenus(e, a.id) >= AP.maxParAlliance) {
      atheriaApBarre(server, l, 'Avant-poste : ' + l[1] + ' — ton alliance en tient déjà ' + AP.maxParAlliance, 'white', 0)
      return
    }
    if (s.tenu && !atheriaApConnecte(server, s.tenu) && !atheriaApLiveEnCours(server)) {
      atheriaApBarre(server, l, 'Avant-poste : ' + l[1] + ' — personne de ' + s.nom + ' n\'est là pour le défendre', 'white', 0)
      return
    }
    if (s.prise != a.id) { s.prise = a.id; s.avance = 0 }
    s.avance += 1
    change = true
    atheriaApBarre(server, l, 'Prise de l\'avant-poste : ' + l[1] + (s.tenu ? ' (tenu par ' + s.nom + ')' : ''), 'yellow', s.avance)
    if (s.avance >= AP.dureePrise) {
      var ancien = s.nom, ancienId = s.tenu
      s.tenu = a.id; s.nom = a.nom; s.vu = now; s.prise = null; s.avance = 0
      joueurs.forEach(q => {
        var dx = q.x - l[2], dz = q.z - l[3]
        if (dx * dx + dz * dz > AP.rayon * AP.rayon) return
        routeXp(q, 60)
        if (typeof atheriaHonneur === 'function') atheriaHonneur(q, 'avantpostes', 1, 'ap:' + l[0])
      })
      atheriaHudRadioTous(server, 'avantpostes', 'tient maintenant ' + l[1] + (ancien ? ', pris à ' + ancien : '') + '.', a.nom)
      atheriaApVerre(server, e, l)
      if (typeof atheriaRenommee === 'function') atheriaRenommee(server, a.id, a.nom, 'avantposte_pris')
      if (ancienId && typeof atheriaRenDeclarerRivalite === 'function' && atheriaAllianceGroupe(ancienId) && atheriaAllianceGroupe(a.id)) atheriaRenDeclarerRivalite(server, a, { id: ancienId, nom: ancien }, 'avant-poste de ' + l[1] + ' pris')
      joueurs.forEach(q => { if (atheriaAlliance(q).id == a.id) atheriaHudBanniere(q, 'fin', 'Avant-poste pris', l[1], 'Votre faisceau est allumé. Avantage : ' + AP.avantages[l[4]].texte + '. Les gains vont dans la caisse au pied du faisceau.') })
      if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:white_banner', a.nom + ' a pris l\'avant-poste de ' + l[1] + (ancien ? ' à ' + ancien : '') + '.', 'bleu')
      server.runCommandSilent('playsound minecraft:event.raid.horn hostile @a[x=' + l[2] + ',y=64,z=' + l[3] + ',distance=..200] ' + l[2] + ' 80 ' + l[3] + ' 3 1.2')
      atheriaApBarre(server, l, 'Avant-poste : ' + l[1] + ' — tenu par ' + a.nom, 'green', AP.dureePrise)
    }
  })
  if (change) atheriaApEcrire(server, e)

  // revenus : une fois par heure (temps réel), dans la caisse de chaque avant-poste tenu
  if (server.tickCount % 1200 != 11) return
  var dernier = server.persistentData.getLong('atheria_ap_paye')
  if (dernier && now - dernier < 3600 * 1000) return
  server.persistentData.putLong('atheria_ap_paye', now)
  AP.lieux.forEach(l => {
    var s = e[l[0]]
    if (!s.tenu || !s.socle) return
    if (typeof atheriaRenommee === 'function') atheriaRenommee(server, s.tenu, s.nom, 'avantposte_heure')
    server.runCommandSilent('forceload add ' + l[2] + ' ' + l[3])
    server.scheduleInTicks(40, () => {
      var be = atheriaApCaisse(server, s)
      if (be) {
        var deja = atheriaApCaisseCompter(be, 'atheria:bon_caf'), gain = Math.min(AP.caisseMax - deja, AP.gainHeure * atheriaApMembres(s.tenu))
        if (gain > 0) {
          gain = atheriaApCaisseAjouter(be, 'atheria:bon_caf', gain)
          var temoin = server.players.filter(q => atheriaAlliance(q).id == s.tenu)[0]
          if (temoin && typeof atheriaEcoNoter === 'function') atheriaEcoNoter(temoin, 'avantpostes', gain)
        }
        var av = AP.avantages[l[4]]
        if (av.heures && (!s.prod || now - s.prod >= av.heures * 3600 * 1000 - 60000)) {
          var e2 = atheriaApEtat(server); e2[l[0]].prod = now; atheriaApEcrire(server, e2)
          if (av.objet) atheriaApCaisseAjouter(be, av.objet, 1)
          if (av.table) server.runCommandSilent('loot insert ' + (s.socle.x + 1) + ' ' + (s.socle.y + 1) + ' ' + (s.socle.z + 1) + ' loot ' + av.table)
        }
        server.players.forEach(q => { if (atheriaAlliance(q).id == s.tenu) atheriaHudRadio(q, 'avantpostes', 'La caisse de ' + l[1] + ' se remplit : ' + atheriaApCaisseCompter(be, 'atheria:bon_caf') + ' bons. Passez la vider avant qu\'on la pille.') })
      }
      server.runCommandSilent('forceload remove ' + l[2] + ' ' + l[3])
    })
  })
})

// le socle ne se casse pas et ne saute pas (la caisse s'ouvre, elle ne se casse pas)
BlockEvents.broken(event => {
  var b = event.block
  if (event.player && event.player.isCreative()) return
  if (String(b.level.dimension) != 'minecraft:overworld') return
  if (atheriaApSurSocle(atheriaApEtat(event.server), b.x, b.y, b.z)) event.cancel()
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.bus.api.EventPriority').LOWEST, 'net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', event => {
  try {
    var level = event.getLevel()
    if (level.isClientSide()) return
    var e = atheriaApEtat(level.getServer()), liste = event.getAffectedBlocks(), garder = [], n = 0
    for (var i = 0; i < liste.size(); i++) {
      var bp = liste.get(i)
      if (atheriaApSurSocle(e, bp.getX(), bp.getY(), bp.getZ())) n++
      else garder.push(bp)
    }
    if (n > 0) { liste.clear(); garder.forEach(q => liste.add(q)) }
  } catch (x) { }
})

// les faisceaux sont posés au premier démarrage (et reposés par /avantpostes poser)
ServerEvents.loaded(event => {
  var server = event.server
  server.scheduleInTicks(200, () => {
    var e = atheriaApEtat(server)
    AP.lieux.forEach((l, i) => server.scheduleInTicks(i * 80, () => atheriaApSocle(server, atheriaApEtat(server), l, false)))
  })
})

// voyage vers Sada (avantage « port ») : depuis le district de Longoni, 10 s sans bouger, pas en combat
var AP_VOYAGES = {}
function atheriaApVoyage(p) {
  var server = p.server, e = atheriaApEtat(server), l = AP.lieux.filter(x => x[4] == 'port')[0], s = e[l[0]]
  if (!atheriaApAvantage(p, 'port')) return atheriaHudActionDemandee(p, 'minecraft:oak_boat', 'Ton alliance doit tenir ' + l[1] + ' pour y voyager.', 'rouge')
  var zs = typeof atheriaZoneSure === 'function' ? atheriaZoneSure(p.level, p.x, p.z) : null
  if (!zs || String(zs.nom).indexOf('longoni') != 0) return atheriaHudActionDemandee(p, 'minecraft:oak_boat', 'Le voyage part du district de Longoni.', 'rouge')
  if (p.server.tickCount - (p.getLastHurtByMobTimestamp ? p.getLastHurtByMobTimestamp() : -9999) < AP.voyage.combat * 20) return atheriaHudActionDemandee(p, 'minecraft:oak_boat', 'Pas de voyage en plein combat.', 'rouge')
  if (atheriaCompter(p, 'atheria:bon_caf') < AP.voyage.prix) return atheriaHudActionDemandee(p, 'minecraft:oak_boat', 'Le passeur demande ' + AP.voyage.prix + ' bons.', 'rouge')
  var k = String(p.uuid), x0 = p.x, z0 = p.z
  if (AP_VOYAGES[k]) return
  AP_VOYAGES[k] = true
  for (var t = 0; t <= AP.voyage.attente; t++) {
    (function (t) {
      server.scheduleInTicks(t * 20, () => {
        if (!AP_VOYAGES[k]) return
        var q = server.getPlayerList().getPlayer(p.uuid)
        if (!q || !q.isAlive() || Math.abs(q.x - x0) > 0.7 || Math.abs(q.z - z0) > 0.7) { delete AP_VOYAGES[k]; if (q) atheriaHudAction(q, 'minecraft:oak_boat', 'Voyage annulé : il fallait rester sur place.', 'rouge'); return }
        if (t < AP.voyage.attente) return atheriaHudAction(q, 'minecraft:oak_boat', 'Le passeur prépare la barque pour ' + l[1] + '…', 'ambre', t / AP.voyage.attente)
        delete AP_VOYAGES[k]
        if (atheriaRetirer(q, 'atheria:bon_caf', AP.voyage.prix) !== AP.voyage.prix) return
        if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(q, 'voyage_sada', -AP.voyage.prix)
        var so = s.socle || { x: l[2], y: 80, z: l[3] }
        q.teleportTo(so.x + 3.5, so.y + 1, so.z + 0.5)
        atheriaHudBanniere(q, 'info', 'Voyage', l[1], 'Le passeur te dépose au port. Le retour se fait à pied ou en véhicule.')
      })
    })(t)
  }
}

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('avantpostes')
    .then(event.commands.literal('voyage').executes(ctx => { var p = ctx.source.player; if (p) atheriaApVoyage(p); return 1 }))
    .then(event.commands.literal('poser').requires(s => s.hasPermission(2)).executes(ctx => {
      var server = ctx.source.server
      AP.lieux.forEach((l, i) => server.scheduleInTicks(i * 80, () => atheriaApSocle(server, atheriaApEtat(server), l, true)))
      return 1
    }))
    .executes(ctx => {
    var p = ctx.source.player
    if (!p) return 0
    var e = atheriaApEtat(p.server), a = atheriaAlliance(p)
    if (typeof atheriaHud === 'function') {
      // carte de l'île à l'écran (mod atheria_hud) : chaque avant-poste et qui le tient
      var now = Date.now()
      atheriaHud(p, { t: 'ecran', genre: 'avantpostes', json: JSON.stringify({
        lieux: AP.lieux.map(l => {
          var s = e[l[0]]
          return [l[1], l[2], l[3], s.tenu == a.id ? 'toi' : s.tenu ? 'autre' : 'libre', s.nom || '',
            s.tenu ? Math.max(0, AP.abandonHeures * 3600 * 1000 - (now - s.vu)) : 0, s.prise ? Math.round(100 * s.avance / AP.dureePrise) : 0]
        }),
        alliance: a.nom, x: p.x, z: p.z, gain: AP.gainHeure, duree: AP.dureePrise, abandon: AP.abandonHeures, max: AP.maxParAlliance
      }) })
      return 1
    }
    p.tell(Text.gold('— Avant-postes de l\'île —'))
    AP.lieux.forEach(l => {
      var s = e[l[0]]
      var ligne = l[1] + ' (' + l[2] + ', ' + l[3] + ') : ' + (s.tenu ? 'tenu par ' + s.nom : 'libre')
      p.tell(s.tenu == a.id ? Text.green(ligne) : (s.tenu ? Text.red(ligne) : Text.gray(ligne)))
    })
    p.tell(Text.darkGray('3 minutes sur place sans adversaire pour le prendre. ' + AP.gainHeure + ' bons par heure et par membre dans la caisse du faisceau. Libre s\'il est laissé 24 h sans visite.'))
    return 1
  }))
})
