// Atheria - hordes aléatoires autour d'un joueur (bêta du 20/12, Mika : « Le système d'horde et de défense de la porte de
// manière automatique doit être retiré, il est remplacé par l'event, donc les hordes doivent changer et devenir un
// évènement aléatoire autour du joueur » ; « En ayant lancé la horde, je n'arrivais plus à l'arrêter »).
// Avant : The Hordes lançait une horde tous les 7 jours de jeu pour tout le serveur, et « La première nuit » défendait la
// porte de Longoni toute seule. Le serveur garde son heure figée : la horde du mod repartait dès qu'on l'arrêtait.
// Maintenant (config/hordes-common.toml : hordesCommandOnly = true, le mod ne lance plus rien) :
//  - de temps en temps, une horde vient chercher UN joueur là où il est (jamais dans une zone sûre, jamais un nouveau
//    avant le contrôle de Rayek, jamais pendant une soirée live ou une cinématique) : plus souvent la nuit, au plus une
//    toutes les 75 minutes pour un même joueur, deux à la fois sur le serveur ;
//  - 20 s d'alerte (bannière, cor), puis 3 vagues en 2 minutes, nées à 26-40 blocs au niveau de la rue, qui foncent sur
//    lui ; leur nombre et leur dureté suivent son stade et les survivants autour de lui ;
//  - fin quand tout est abattu, ou au bout de 4 minutes : ce qui reste et ne voit personne s'en va ;
//  - paye comme avant (1 bon pour 2 infectés, au plus 20, 8 de plus pour avoir tenu sans mourir, munitions au calibre),
//    pour la cible et tous ceux qui ont abattu un infecté de la horde.
// Équipe (op) : /atheria_horde lancer <joueur> · /atheria_horde stop · /atheria_horde etat
var HORDE = {
  bonsParKills: 2,      // 1 bon pour 2 infectés
  plafond: 20,
  tenuMin: 5,
  tenuBons: 8,
  rayonGarde: 24,       // à la fin, un infecté de la horde qui a une cible ou un joueur à moins de 24 blocs reste
  ballesParKill: 1.5,
  ballesMin: 8,
  ballesMax: 90,
  // tirage
  testSec: 30,                 // un tirage par joueur toutes les 30 s
  chanceJour: 1 / 360,         // ≈ une fois par 3 h de jeu le jour
  chanceNuit: 1 / 120,         // ≈ une fois par heure la nuit
  pauseJoueurMin: 75,          // au plus une horde toutes les 75 min pour un même joueur
  premiereMin: 20,             // pas avant 20 min de jeu après la connexion
  ecartServeurMin: 8,          // deux hordes ne partent pas à moins de 8 min d'écart sur le serveur
  maxEnMeme: 2,
  // déroulé
  alerteSec: 20, vagues: [0, 55, 110], dureeSec: 240,
  distMin: 26, distMax: 40,
  // [créature, poids, stade mini]
  types: [['minecraft:zombie', 4, 1], ['spore:inf_human', 5, 1], ['spore:inf_villager', 2, 1], ['minecraft:husk', 1, 1],
    ['spore:inf_wanderer', 2, 2], ['spore:leaper', 1, 2], ['spore:slasher', 2, 3], ['spore:howler', 1, 3], ['spore:spitter', 1, 3],
    ['spore:knight', 2, 4], ['spore:brute', 1, 4], ['spore:griefer', 1, 5]],
  hordes: {},                  // id -> { id, cible, t0, vague, x, z, fini }
  dernier: 0
}

// une horde en cours sur le serveur (sans joueur) ou qui concerne ce joueur (cible, ou à moins de 48 blocs de la cible)
function atheriaHordeActive(server, p) {
  var ids = Object.keys(HORDE.hordes)
  if (!p) return ids.length > 0
  for (var i = 0; i < ids.length; i++) {
    var h = HORDE.hordes[ids[i]]
    if (h.cible == String(p.username)) return true
    var c = server.getPlayerList().getPlayerByName(h.cible)
    if (c && c.distanceToSqr(p) < 48 * 48) return true
  }
  return false
}

// fiche de la nuit du joueur : { jour, kills, mort, paye }
function atheriaHordeFiche(p, jour) {
  var d = p.persistentData
  if (d.getInt('atheria_horde_jour') != jour) {
    d.putInt('atheria_horde_jour', jour)
    d.putInt('atheria_horde_kills', 0)
    d.putBoolean('atheria_horde_mort', false)
    d.putBoolean('atheria_horde_paye', false)
    d.putInt('atheria_horde_verse', 0)
    d.putInt('atheria_horde_kills_balles', 0)
    d.putBoolean('atheria_horde_tenu', false)
  }
  return d
}

// Paye ce qui est dû pour la nuit de la fiche. 11/12 : une nuit peut être coupée puis reprendre le même jour (le dernier
// joueur se déconnecte en pleine horde, l'heure s'arrête, il revient : même nuit). On retient donc ce qui a déjà été versé
// (atheria_horde_verse) et on ne paye que la différence : rien n'est payé deux fois, et les infectés abattus après la
// reprise ne sont plus perdus (avant, la fiche restait marquée « payée » jusqu'au lendemain).
function atheriaHordePayer(p) {
  var d = p.persistentData
  if (d.getInt('atheria_horde_jour') < 0 || d.getBoolean('atheria_horde_paye') || !d.contains('atheria_horde_jour')) return 0
  d.putBoolean('atheria_horde_paye', true)
  var kills = d.getInt('atheria_horde_kills'), mort = d.getBoolean('atheria_horde_mort')
  var bons = Math.min(HORDE.plafond, Math.floor(kills / HORDE.bonsParKills))
  var tenu = kills >= HORDE.tenuMin && !mort
  if (tenu) bons += HORDE.tenuBons
  if (tenu && !d.getBoolean('atheria_horde_tenu')) {
    d.putBoolean('atheria_horde_tenu', true)
    if (typeof atheriaAoAvancer === 'function') atheriaAoAvancer(p, 'horde', 1)
  }
  var verse = d.getInt('atheria_horde_verse'), du = bons - verse
  // 25/12 : 0 ou 1 infecté abattu = rien à payer, mais la fin se dit quand même (seule la musique s'arrêtait)
  if (du <= 0) { if (verse <= 0) atheriaHudAction(p, 'minecraft:zombie_head', 'La horde est passée.', 'ambre'); return 0 }
  d.putInt('atheria_horde_verse', bons)
  atheriaEcoDonner(p, du, 'horde')
  // munitions : seulement pour les infectés pas encore comptés (nuit coupée puis reprise le même jour)
  var dejaBalles = d.getInt('atheria_horde_kills_balles')
  var balles = atheriaHordeMunitions(p, kills - dejaBalles)
  if (balles > 0) d.putInt('atheria_horde_kills_balles', kills)
  atheriaHudBanniere(p, 'fin', 'Horde repoussée', tenu ? 'Tu as tenu' : 'La horde est passée',
    // deux lignes au plus sur le bandeau : la phrase est raccourcie quand il y a des munitions à annoncer
    kills + ' infecté' + (kills > 1 ? 's' : '') + ' abattu' + (kills > 1 ? 's' : '') + (balles > 0 ? ' : ' : ' : ') + du + ' bons CAF' + (verse > 0 ? ' de plus' : '') +
    (tenu && verse < HORDE.tenuBons ? ', dont ' + HORDE.tenuBons + (balles > 0 ? ' pour avoir tenu' : ' pour avoir tenu jusqu\'au bout') : '') +
    (balles > 0 ? (tenu && verse < HORDE.tenuBons ? ', et ' : ' et ') + balles + ' munition' + (balles > 1 ? 's' : '') : '') + '.')
  return du
}

// valeur d'une munition en bons (grille de l'économie) ; à défaut, d'après les dégâts de l'arme (6 = une balle de 9 mm)
function atheriaHordeValeurBalle(cal, donnees) {
  try {
    if (typeof ATHERIA_VALEURS !== 'undefined') {
      var v = ATHERIA_VALEURS['tacz:ammo{' + cal + '}']
      if (v && v[0] > 0) return Number(v[0])
    }
  } catch (e) {}
  var ref = 0.264
  try {
    var b = donnees.getBulletData(), deg = Number(b.getDamageAmount()) * Math.max(1, Number(b.getBulletAmount()))
    var ex = b.getExplosionData()
    if (ex != null) deg += Number(ex.getDamage())
    return ref * Math.max(1, deg / 6)
  } catch (e) {}
  return ref * 2
}

// munitions récupérées sur la nuit, au calibre de l'arme du joueur ; rien s'il n'a pas d'arme à feu ou n'a rien abattu.
// Un joueur mort ou à terre à l'aube les reçoit à sa réapparition (données au sol d'un mort, elles étaient perdues).
function atheriaHordeMunitions(p, kills) {
  if (kills < 1) return 0
  var gid = ''
  try {
    var DC = Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA
    var lire = st => { if (!gid && st && !st.isEmpty() && String(st.id) == 'tacz:modern_kinetic_gun') { var cd = st.get(DC); if (cd) gid = String(cd.copyTag().getString('GunId')) } }
    lire(p.getMainHandItem())
    var inv = p.getInventory()
    for (var i = 0; i < inv.getContainerSize() && !gid; i++) lire(inv.getItem(i))
    if (!gid) return 0
    var idx = Java.loadClass('com.tacz.guns.api.TimelessAPI').getCommonGunIndex(Java.loadClass('net.minecraft.resources.ResourceLocation').parse(gid))
    if (!idx.isPresent()) return 0
    var donnees = idx.get().getGunData()
    var cal = String(donnees.getAmmoId())
    if (!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(cal)) return 0
    var equiv = Math.max(HORDE.ballesMin, Math.min(HORDE.ballesMax, Math.round(kills * HORDE.ballesParKill)))
    var n = Math.max(1, Math.round(equiv * 0.264 / atheriaHordeValeurBalle(cal, donnees))) | 0
    if (!p.isAlive() || p.getHealth() <= 0) {
      p.persistentData.putString('atheria_horde_balles_cal', cal)
      p.persistentData.putInt('atheria_horde_balles_n', n)
      return n
    }
    atheriaHordeDonnerBalles(p, cal, n)
    return n
  } catch (e) {
    console.error('[Atheria horde] munitions ' + e)
    return 0
  }
}

function atheriaHordeDonnerBalles(p, cal, n) {
  p.server.runCommandSilent('give ' + p.username + ' tacz:ammo[minecraft:custom_data={AmmoId:"' + cal + '"}] ' + (n | 0))
}

// munitions dues à un joueur qui était mort à l'aube
function atheriaHordeBallesDues(p) {
  var d = p.persistentData
  if (!d.contains('atheria_horde_balles_n')) return
  var n = d.getInt('atheria_horde_balles_n'), cal = String(d.getString('atheria_horde_balles_cal'))
  d.remove('atheria_horde_balles_n')
  d.remove('atheria_horde_balles_cal')
  if (n > 0 && /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(cal)) atheriaHordeDonnerBalles(p, cal, n)
}

PlayerEvents.respawned(event => {
  var p = event.player
  p.server.scheduleInTicks(20, () => { if (p.isAlive()) atheriaHordeBallesDues(p) })
})

function atheriaHordeStade(p) {
  try { return Math.max(1, typeof atheriaStadeLu === 'function' ? atheriaStadeLu(p) : 1) } catch (e) { return 1 }
}

function atheriaHordeTirage(stade) {
  var l = HORDE.types.filter(t => t[2] <= stade), tot = 0
  l.forEach(t => tot += t[1])
  var r = Math.random() * tot
  for (var i = 0; i < l.length; i++) { r -= l[i][1]; if (r <= 0) return l[i][0] }
  return l[0][0]
}

// le joueur peut-il être la cible d'une horde maintenant ? (texte de la raison, '' si oui)
function atheriaHordeRefus(p) {
  if (!p || !p.isAlive() || p.isSpectator() || p.isCreative()) return 'pas en jeu'
  if (String(p.level.dimension) != 'minecraft:overworld') return 'hors de l\'île'
  if (!p.tags.contains('q_ch1_checkpoint')) return 'nouveau (avant Rayek)'
  if (typeof atheriaZoneSure === 'function' && atheriaZoneSure(p.level, p.x, p.z) != null) return 'zone sûre'
  if (typeof atheriaLiveEtat === 'function' && atheriaLiveEtat(p.server)) return 'soirée live en cours'
  // 22/12 : la sirène et la lune de sang du récit ont déjà leur horde (atheria_campagne.js) : pas de horde au hasard par-dessus
  if (typeof atheriaEvtEnCours === 'function' && atheriaEvtEnCours(p.server)) return 'soirée du récit en cours'
  if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return 'cinématique'
  // 25/12 : pas de horde au hasard par-dessus un raid de base (le raid, lui, refusait déjà de partir pendant une horde)
  if (typeof atheriaRaidIci === 'function' && atheriaRaidIci({ x: p.x, z: p.z })) return 'raid de base en cours'
  return ''
}

function atheriaHordeLancer(server, p) {
  var id = (server.persistentData.getInt('atheria_horde_id') + 1) | 0
  server.persistentData.putInt('atheria_horde_id', id)
  var h = { id: id, cible: String(p.username), t0: server.tickCount, vague: 0, n: 0, fini: false }
  HORDE.hordes[id] = h
  HORDE.dernier = Date.now()
  p.persistentData.putLong('atheria_horde_derniere', Date.now())
  server.players.forEach(o => {
    if (o.distanceToSqr(p) > 48 * 48) return
    atheriaHordeFiche(o, id).putBoolean('atheria_horde_paye', false)
    atheriaHudBanniere(o, 'danger', 'Horde', String(o.username) == h.cible ? 'Ils viennent pour toi' : 'Une horde approche',
      // 25/12 : « Le bruit les a attirés » retiré : la horde est un tirage au hasard, la phrase accusait à tort un joueur silencieux
      'Ils seront là dans ' + HORDE.alerteSec + ' secondes : trouve un endroit à défendre. Chaque infecté abattu se paye.')
    server.runCommandSilent('execute as ' + o.username + ' at @s run playsound minecraft:event.raid.horn hostile @s ~ ~ ~ 0.9 0.8')
  })
  console.info('[Atheria horde] horde ' + id + ' sur ' + h.cible)
  return h
}

function atheriaHordeVague(server, h, p) {
  var level = p.level, stade = atheriaHordeStade(p), autour = 0
  // les objets Java ne se comparent pas avec == d'un appel à l'autre : on compare les noms
  server.players.forEach(o => { if (String(o.username) != h.cible && !o.isSpectator() && o.distanceToSqr(p) < 40 * 40) autour++ })
  // stade 1 (pas encore d'arme à feu) : 4 par vague au lieu de 6, pour qu'un nouveau au corps à corps ait sa chance
  var n = (stade <= 1 ? 4 : 4 + 2 * stade) + 2 * autour, faits = 0
  for (var essai = 0; essai < n * 4 && faits < n; essai++) {
    var a = Math.random() * Math.PI * 2, d = HORDE.distMin + Math.random() * (HORDE.distMax - HORDE.distMin)
    var x = Math.floor(p.x + Math.cos(a) * d), z = Math.floor(p.z + Math.sin(a) * d)
    if (typeof atheriaZoneSure === 'function' && atheriaZoneSure(level, x, z) != null) continue
    var y = atheriaSolSortie(level, x, z)
    if (y == -9999 || Math.abs(y - p.y) > 10) y = atheriaSolAHauteur(level, x, Math.floor(p.y), z, 6, 4)
    if (y == -9999) continue
    var m = level.createEntity(atheriaHordeTirage(stade))
    if (!m) continue
    m.setPos(x + 0.5, y, z + 0.5)
    m.addTag('atheria_horde_nuit'); m.addTag('atheria_horde_' + h.id)
    m.setPersistenceRequired()
    m.spawn()
    try { m.setTarget(p) } catch (e) { }
    faits++
  }
  h.n += faits
  return faits
}

function atheriaHordeMembres(server, h) {
  var l = []
  server.overworld().getEntities().forEach(e => { if (e.isAlive() && e.tags.contains('atheria_horde_' + h.id)) l.push(e) })
  return l
}

// fin : paye, retire ce qui ne voit personne
function atheriaHordeFinir(server, h, tout) {
  h.fini = true
  delete HORDE.hordes[h.id]
  var r2 = HORDE.rayonGarde * HORDE.rayonGarde, retires = 0
  atheriaHordeMembres(server, h).forEach(e => {
    var proche = false
    if (!tout) server.players.forEach(p => { if (!proche && p.distanceToSqr(e) < r2) proche = true })
    if (proche) { e.removeTag('atheria_horde_' + h.id); return }
    e.discard(); retires++
  })
  var meilleur = null, max = 0
  server.players.forEach(p => {
    if (p.persistentData.getInt('atheria_horde_jour') != h.id) return
    var k = p.persistentData.getInt('atheria_horde_kills')
    if (k > max) { max = k; meilleur = p }
    if (p.isAlive()) atheriaHordePayer(p)
  })
  if (meilleur && max >= 10 && typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:zombie_head', meilleur.username + ' a repoussé une horde : ' + max + ' infectés abattus.', 'ambre')
  console.info('[Atheria horde] horde ' + h.id + ' finie (' + retires + ' retirés)')
}

ServerEvents.tick(event => {
  var server = event.server
  // hordes en cours : une fois par seconde
  if (server.tickCount % 20 == 7) Object.keys(HORDE.hordes).forEach(k => {
    var h = HORDE.hordes[k], p = server.getPlayerList().getPlayerByName(h.cible), t = (server.tickCount - h.t0) / 20
    var membres = atheriaHordeMembres(server, h)
    if (p && p.isAlive() && h.vague < HORDE.vagues.length && t >= HORDE.alerteSec + HORDE.vagues[h.vague]) {
      if (!atheriaHordeRefus(p) || h.vague > 0) atheriaHordeVague(server, h, p)
      h.vague++
    }
    // ils ne lâchent pas leur cible (ni pour un habitant, ni pour un autre monstre)
    if (p && p.isAlive()) membres.forEach(m => { try { if (m.getTarget() == null && m.distanceToSqr(p) < 64 * 64) m.setTarget(p) } catch (e) { } })
    var finie = h.vague >= HORDE.vagues.length && membres.length == 0
    if (finie || t >= HORDE.alerteSec + HORDE.dureeSec || !p) atheriaHordeFinir(server, h, false)
  })
  // tirage
  if (server.tickCount % (HORDE.testSec * 20) != 13 || server.players.isEmpty()) return
  if (Object.keys(HORDE.hordes).length >= HORDE.maxEnMeme || Date.now() - HORDE.dernier < HORDE.ecartServeurMin * 60000) return
  var nuit = (server.overworld().getDayTime() % 24000) >= 13000 && (server.overworld().getDayTime() % 24000) <= 23000
  var candidats = []
  server.players.forEach(p => {
    if (atheriaHordeRefus(p) || atheriaHordeActive(server, p)) return
    var d = p.persistentData, derniere = d.getLong('atheria_horde_derniere'), co = d.getLong('atheria_horde_connexion')
    if (Date.now() - derniere < HORDE.pauseJoueurMin * 60000 || Date.now() - co < HORDE.premiereMin * 60000) return
    candidats.push(p)
  })
  for (var i = 0; i < candidats.length; i++) {
    if (Math.random() < (nuit ? HORDE.chanceNuit : HORDE.chanceJour)) { atheriaHordeLancer(server, candidats[i]); return }
  }
})

// ce qui reste d'une horde finie avant un redémarrage ne revient pas
EntityEvents.spawned(event => {
  var e = event.entity
  if (!e.tags.contains('atheria_horde_nuit')) return
  var garde = false
  Object.keys(HORDE.hordes).forEach(k => { if (e.tags.contains('atheria_horde_' + k)) garde = true })
  // 25/12 : retiré pour de bon, comme le dit la ligne du dessus (atheria_campagne.js et atheria_live.js font de même).
  // Seule l'étiquette partait : ces infectés marqués « ne disparaît jamais » restaient autour des bases après un
  // redémarrage, un /reload en pleine horde ou le retour d'un joueur dans un secteur quitté, semaine après semaine.
  if (!garde) event.cancel()
})

EntityEvents.death(event => {
  var e = event.entity
  if (e.isPlayer()) {
    var id = e.persistentData.getInt('atheria_horde_jour')
    if (HORDE.hordes[id]) {
      e.persistentData.putBoolean('atheria_horde_mort', true)
      // 25/12 : la cible est morte : plus de nouvelle vague. Les suivantes naissaient autour d'elle dès sa réapparition,
      // donc autour de son lit, sans équipement (son sac est resté sur place) et sans nouvelle alerte.
      if (HORDE.hordes[id].cible == String(e.username)) HORDE.hordes[id].vague = HORDE.vagues.length
    }
    return
  }
  if (!e.tags.contains('atheria_horde_nuit')) return
  var h = null
  Object.keys(HORDE.hordes).forEach(k => { if (e.tags.contains('atheria_horde_' + k)) h = HORDE.hordes[k] })
  var src = event.source, tueur = src ? src.actual : null
  if (!h || !tueur || !tueur.isPlayer()) return
  var d = atheriaHordeFiche(tueur, h.id)
  d.putInt('atheria_horde_kills', d.getInt('atheria_horde_kills') + 1)
  var k = d.getInt('atheria_horde_kills')
  if (k % 5 == 0) atheriaHudAction(tueur, 'minecraft:zombie_head', k + ' infectés de la horde : ' + Math.min(HORDE.plafond, Math.floor(k / HORDE.bonsParKills)) + ' bons à la fin', 'ambre')
})

PlayerEvents.loggedIn(event => {
  var p = event.player, d = p.persistentData
  d.putLong('atheria_horde_connexion', Date.now())
  if (p.isAlive()) atheriaHordeBallesDues(p)
  // horde finie pendant son absence : ce qu'il avait gagné lui est versé
  if (d.contains('atheria_horde_jour') && !HORDE.hordes[d.getInt('atheria_horde_jour')] && !d.getBoolean('atheria_horde_paye'))
    p.server.scheduleInTicks(200, () => { if (p.isAlive()) atheriaHordePayer(p) })
})

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  var dire = (ctx, s) => { ctx.source.sendSystemMessage(Text.of(s)); return 1 }
  event.register(C.literal('atheria_horde').requires(s => s.hasPermission(2))
    .then(C.literal('lancer').then(C.argument('joueur', A.STRING.create(event)).executes(ctx => {
      var server = ctx.source.server, p = server.getPlayerList().getPlayerByName(A.STRING.getResult(ctx, 'joueur'))
      if (!p) return dire(ctx, 'Joueur introuvable.')
      var refus = atheriaHordeRefus(p)
      if (refus && refus != 'nouveau (avant Rayek)') return dire(ctx, 'Pas maintenant : ' + refus + '.')
      atheriaHordeLancer(server, p)
      return dire(ctx, 'Horde lancée sur ' + p.username + ' : elle arrive dans ' + HORDE.alerteSec + ' s.')
    })))
    .then(C.literal('stop').executes(ctx => {
      var server = ctx.source.server, n = 0
      Object.keys(HORDE.hordes).forEach(k => { atheriaHordeFinir(server, HORDE.hordes[k], true); n++ })
      // et ce qu'aurait lancé The Hordes à la main (/hordes start)
      server.players.forEach(p => server.runCommandSilent('hordes stop ' + p.username))
      return dire(ctx, n ? n + ' horde(s) arrêtée(s), infectés retirés.' : 'Aucune horde en cours.')
    }))
    .then(C.literal('etat').executes(ctx => {
      var ids = Object.keys(HORDE.hordes)
      return dire(ctx, ids.length ? ids.map(k => { var h = HORDE.hordes[k]; return 'horde ' + k + ' sur ' + h.cible + ', vague ' + h.vague + '/' + HORDE.vagues.length + ', ' + h.n + ' infectés lâchés' }).join(' ; ') : 'Aucune horde en cours.')
    })))
})
