// Atheria : les compagnons pendant le rallye de la RN1.
//
// Essai du 24/12 (banc, version en ligne) : un chien gardé suit la voiture de son joueur en réapparaissant à côté d'elle
// plus d'une fois par seconde, sur la piste, puis reste à l'arrivée, à 1,5 km, quand l'équipage est ramené. Sur le PC, le
// même jour, le chien guide d'un joueur qui n'a pas encore choisi réapparaissait derrière sa voiture toute la course.
// Tant que son joueur est pris par le rallye, un compagnon l'attend donc assis, à l'abri, là où ce joueur reviendra (au
// bord de la route si c'est sur le tracé). Il se relève à son retour.
//  - Loup ou chat apprivoisé du jeu de base (le chien gardé en est un) : déplacé, assis, marqué ; aucun dégât tant que le
//    rallye dure. Celui que son joueur avait déjà fait asseoir ne bouge que s'il est sur la piste, et reste assis après.
//  - Chien guide du prologue (mod atheria_accueil, jamais enregistré, vu de son seul joueur, recréé par le mod dès qu'il
//    manque) : on se sert de sa mémoire « assis » (atheria_accueil_assis). Notée dans un monde qui n'existe pas, elle
//    empêche le mod de le recréer ; retirée au retour du joueur, il réapparaît près de lui. Elle est dans les données
//    du joueur que lit le mod (p.forgePersistentData) : p.persistentData est un autre tiroir, que le mod ne voit pas
//    (vrai jeu, 24/12 : la note écrite au mauvais endroit restait sans effet, le chien revenait chaque seconde).
// Tout tient dans les marques de l'animal et les données du joueur : une coupure du serveur ne perd rien. Hors rallye,
// une marque oubliée ne protège plus rien ; son joueur relève l'animal d'un clic.
var RCOMP = {
  mots: { 'minecraft:wolf': 'chien', 'minecraft:cat': 'chat', 'atheria_accueil:chien_guide': 'chien' },
  guide: 'atheria_accueil:chien_guide',
  rayon: 64,      // cherché à 64 blocs de son joueur : un animal debout le suit de près, un animal assis peut être à l'autre bout de la grille
  suite: 24,      // filet du retour : debout à moins de 24 blocs, il part avec son joueur
  essais: 15,     // après le retour de son joueur, cherché autour de lui toutes les 2 s, 15 fois (le lieu se charge)
  bord: 7,        // à moins de 7 blocs de l'axe du tracé, on est sur la piste (demi-largeur 5 au plus)
  lats: [8, 9, 10],   // places du bas-côté, en blocs depuis l'axe : au centre d'un bloc, donc jamais à moins de 7,2
  CT: Java.loadClass('net.minecraft.nbt.CompoundTag'),
  Apprivoise: Java.loadClass('net.minecraft.world.entity.TamableAnimal')
}

function rcompPris(p) {
  return RAL.on && (ralDe(p.username) != null || p.persistentData.contains('atheria_rallye_retour'))
}

// les compagnons de ce joueur à moins de « rayon » blocs
function rcompAutour(p, rayon) {
  var l = [], moi = '' + p.uuid
  p.level.getEntitiesOfClass(RCOMP.Apprivoise, p.getBoundingBox().inflate(rayon)).forEach(e => {
    if (RCOMP.mots['' + e.type] && e.isAlive() && e.getOwnerUUID() != null && ('' + e.getOwnerUUID()) == moi) l.push(e)
  })
  return l
}

// déplacement par la commande du jeu : elle charge le lieu d'arrivée le temps d'y poser l'animal, même loin de tout joueur
function rcompTp(server, e, x, y, z, lacet) {
  server.runCommandSilent('execute in minecraft:overworld run tp ' + e.getStringUuid() + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + z.toFixed(2) +
    (lacet == null ? '' : ' ' + lacet.toFixed(1) + ' 0'))
}

// point du tracé le plus proche : [indice, distance au carré]
function rcompProche(x, z) {
  var t = ralTrace(), mi = 0, md = 1e18
  var voir = i => { var dx = t.x[i] - x, dz = t.z[i] - z, d = dx * dx + dz * dz; if (d < md) { md = d; mi = i } }
  for (var i = 0; i < t.n; i += 4) voir(i)
  for (var j = Math.max(0, mi - 4), fin = Math.min(t.n - 1, mi + 4); j <= fin; j++) voir(j)
  return [mi, md]
}

// ni défense du district ni feu de camp au contact, personne d'autre déjà là, pas dans un véhicule garé
function rcompLibre(server, level, x, y, z, lui) {
  if (typeof CHIEN_DEFENSES !== 'undefined')
    for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++)
      if (CHIEN_DEFENSES.test('' + level.getBlock(Math.floor(x) + dx, y + dy, Math.floor(z) + dz).id)) return false
  var libre = true
  level.getEntitiesWithin(AABB.of(x - 0.8, y, z - 0.8, x + 0.8, y + 2, z + 0.8)).forEach(e => { if (e.isLiving() && e != lui) libre = false })
  return libre && rmtsEtranger(server, x, y, z, 1.5, 1.5, null) == null
}

// Une place au bord de la route près de (x, z), du même côté d'abord, tournée vers la piste : [x, y, z, lacet] ou null.
// shortcut: rien si le lieu n'est pas chargé (rspSol le refuse) ; l'animal suit alors son joueur comme avant et revient
// avec lui (rcompSuite). À revoir si un relevé montre ce cas.
function rcompBord(server, x, z, i, lui) {
  if (typeof rspSol !== 'function') return null
  var t = ralTrace(), level = server.overworld(), cote = (x - t.x[i]) * -t.dz[i] + (z - t.z[i]) * t.dx[i] < 0 ? -1 : 1
  var pas = [0, 4, -4, 8, -8], lats = RCOMP.lats
  for (var a = 0; a < pas.length; a++) for (var c = 0; c < 2; c++) for (var b = 0; b < lats.length; b++) {
    var j = Math.max(0, Math.min(t.n - 1, i + pas[a])), lat = (c ? -cote : cote) * lats[b]
    var cx = Math.floor(t.x[j] - t.dz[j] * lat) + 0.5, cz = Math.floor(t.z[j] + t.dx[j] * lat) + 0.5, cy = rspSol(level, cx, cz, t.y[j])
    if (cy != null && rcompLibre(server, level, cx, cy, cz, lui)) return [cx, cy, cz, Math.atan2(-(t.x[j] - cx), t.z[j] - cz) * 180 / Math.PI]
  }
  return null
}

// Où attendre : là où son joueur reviendra. Monté à pied, ce point est son siège sur la grille : au bord de la route.
function rcompPlace(p, lui) {
  var m = String(p.persistentData.getString('atheria_rallye_retour') || '').split(';'), x = +m[0], y = +m[1], z = +m[2]
  if (m.length != 3 || isNaN(x) || isNaN(y) || isNaN(z)) return null
  var pr = rcompProche(x, z)
  return pr[1] < RCOMP.bord * RCOMP.bord ? rcompBord(p.server, x, z, pr[0], lui) : [x, y, z, null]
}

function rcompDire(p, mot) {
  if (!RAL.compDits) RAL.compDits = {}
  if (RAL.compDits[p.username]) return
  RAL.compDits[p.username] = 1
  atheriaHudBanniere(p, 'info', 'Rallye de la RN1', 'Ton ' + mot + ' t\'attend', 'Il reste à l\'abri pendant l\'épreuve. Tu le retrouveras à ton retour.')
}

// Chaque seconde, pour un joueur pris par le rallye : ses compagnons près de lui vont l'attendre.
function rcompVeiller(p) {
  var d = p.persistentData, server = p.server
  rcompAutour(p, RCOMP.rayon).forEach(e => {
    var type = '' + e.type, assis = e.isOrderedToSit(), marque = e.tags.contains('atheria_rallye_attend')
    if (e.isPassenger() || (assis && marque)) return
    if (type == RCOMP.guide) {
      // assis par son joueur hors de la piste (le mod s'en souvient déjà) : il y reste
      if (assis && rcompProche(e.x, e.z)[1] >= RCOMP.bord * RCOMP.bord) return
      // sinon il est noté « assis dans un autre monde » : le mod ne le recrée alors nulle part, donc ni sur la piste ni
      // au paddock, où sa question « le garder ? » s'ouvrait en plein écran (PC, 24/12). rcompRetrouver retire la note
      var la = new RCOMP.CT()
      // le lacet par la tête : en monde solo (PC d'essai) « e.yaw » n'existe pas, un mod de trains y remplace Entity.getYRot
      la.putDouble('x', e.x); la.putDouble('y', e.y); la.putDouble('z', e.z); la.putFloat('r', e.getYHeadRot())
      la.putString('monde', 'atheria:rallye')
      p.forgePersistentData.put('atheria_accueil_assis', la)   // les données du mod, pas celles des scripts (p.persistentData)
      d.putBoolean('atheria_rallye_guide', true)
      e.discard()
      rcompDire(p, RCOMP.mots[type])
      return
    }
    if (assis) {
      // assis par son joueur : protégé comme les autres, déplacé seulement s'il gêne la piste
      var pr = rcompProche(e.x, e.z)
      if (pr[1] < RCOMP.bord * RCOMP.bord) {
        var b = rcompBord(server, e.x, e.z, pr[0], e)
        if (b == null) return
        rcompTp(server, e, b[0], b[1], b[2], b[3])
        rcompDire(p, RCOMP.mots[type])
      }
      e.addTag('atheria_rallye_attend')
      e.addTag('atheria_rallye_assis')
      return
    }
    // en laisse au poing de son joueur : la laisse lui est rendue ; attaché ailleurs, il n'ira nulle part
    if (e.isLeashed()) {
      if (e.getLeashHolder() != p) return
      e.dropLeash(true, false)
      p.give('minecraft:lead')
    }
    var place = rcompPlace(p, e)
    if (place == null) return
    rcompTp(server, e, place[0], place[1], place[2], place[3])
    e.setOrderedToSit(true)
    e.getNavigation().stop()
    e.setTarget(null)
    e.addTag('atheria_rallye_attend')
    d.putInt('atheria_rallye_compagnons', RCOMP.essais)
    console.info('[Atheria rallye] ' + type + ' de ' + p.username + ' mis à l\'attente en ' + Math.floor(place[0]) + ' ' + Math.floor(place[1]) + ' ' + Math.floor(place[2]))
    rcompDire(p, RCOMP.mots[type])
  })
}

// Toutes les 2 secondes, pour un joueur qui n'est plus pris par le rallye : ses compagnons se relèvent.
function rcompRetrouver(p) {
  var d = p.persistentData, guide = d.contains('atheria_rallye_guide')
  if (!guide && !d.contains('atheria_rallye_compagnons')) return
  if (rcompPris(p) || ('' + p.level.dimension) != 'minecraft:overworld') return
  if (guide) { p.forgePersistentData.remove('atheria_accueil_assis'); d.remove('atheria_rallye_guide') }   // le mod le recrée derrière son joueur dans la seconde
  var reste = d.getInt('atheria_rallye_compagnons') - 1
  if (reste > 0) d.putInt('atheria_rallye_compagnons', reste); else d.remove('atheria_rallye_compagnons')
  rcompAutour(p, RCOMP.rayon).forEach(e => {
    if (!e.tags.contains('atheria_rallye_attend')) return
    e.removeTag('atheria_rallye_attend')
    if (e.tags.contains('atheria_rallye_assis')) { e.removeTag('atheria_rallye_assis'); return }
    e.setOrderedToSit(false)
    var ici = 'execute in minecraft:overworld positioned ' + e.x.toFixed(2) + ' ' + (e.y + 0.8).toFixed(2) + ' ' + e.z.toFixed(2) + ' run '
    p.server.runCommandSilent(ici + 'particle minecraft:heart ~ ~ ~ 0.3 0.3 0.3 0.02 6 normal')
    p.server.runCommandSilent(ici + 'playsound minecraft:entity.' + (('' + e.type) == 'minecraft:cat' ? 'cat.purreow' : 'wolf.ambient') + ' neutral @a[distance=..16] ~ ~ ~ 1 1')
    console.info('[Atheria rallye] ' + e.type + ' de ' + p.username + ' relevé')
  })
}

// Filet du retour (appelé par ralRetour) : un compagnon encore debout près de son joueur, faute de place trouvée ou arrivé
// dans la seconde, part avec lui au lieu de rester sur place.
function rcompSuite(p) {
  return rcompAutour(p, RCOMP.suite).filter(e => ('' + e.type) != RCOMP.guide && !e.isOrderedToSit() && !e.isPassenger() && !e.isLeashed())
}
function rcompArrive(p, suite, x, y, z) {
  suite.forEach(e => rcompTp(p.server, e, x, y, z, null))
  p.persistentData.putInt('atheria_rallye_compagnons', RCOMP.essais)
}

// À la mise en grille : tout loup ou chat apprivoisé resté assis sur la piste du départ, celui d'un spectateur aussi, est
// posé au bord de la route. Il reste assis ; seul celui d'un équipier est protégé (rcompVeiller).
function rcompDegager(server) {
  var a = ralPoint(0, 0), b = ralPoint(RALLYE.grilleIdx + RALLYE.grillePas * 8, 0), lim = RCOMP.bord * RCOMP.bord
  var zone = AABB.of(Math.min(a.x, b.x) - 12, Math.min(a.y, b.y) - 8, Math.min(a.z, b.z) - 12, Math.max(a.x, b.x) + 12, Math.max(a.y, b.y) + 8, Math.max(a.z, b.z) + 12)
  server.overworld().getEntitiesOfClass(RCOMP.Apprivoise, zone).forEach(e => {
    var type = '' + e.type
    if (!RCOMP.mots[type] || type == RCOMP.guide || !e.isAlive() || e.getOwnerUUID() == null || !e.isOrderedToSit() || e.isPassenger()) return
    var pr = rcompProche(e.x, e.z), bd = pr[1] < lim ? rcompBord(server, e.x, e.z, pr[0], e) : null
    if (bd != null) rcompTp(server, e, bd[0], bd[1], bd[2], bd[3])
  })
}

ServerEvents.tick(event => {
  var server = event.server, tick = server.tickCount
  var pour = f => server.players.forEach(p => { try { f(p) } catch (e) { if (tick % 200 < 20) console.error('[Atheria rallye] compagnons de ' + p.username + ' : ' + e) } })
  if (RAL.on && tick % 20 == 7) pour(p => { if (rcompPris(p) && !p.isSpectator() && ('' + p.level.dimension) == 'minecraft:overworld') rcompVeiller(p) })
  if (tick % 40 == 27) pour(rcompRetrouver)
})

// Aucun dégât pour un compagnon qui attend, tant que le rallye dure. Un loup ou un chat frappé se relève avant même que
// le coup compte (Wolf.hurt) : on le rassoit aussitôt, sinon il rejoindrait la voiture de son joueur. En premier
// (« highest ») : un coup déjà annulé par une autre règle (joueur à l'abri de sa connexion) ne passerait plus par ici, et
// l'animal resterait debout (banc du 24/12).
NativeEvents.onEvent('highest', 'net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  // jamais d'erreur qui sorte d'ici : elle remonterait dans le tick de l'animal (voir atheria_chien_defenses.js)
  try {
    if (!RAL.on) return
    var e = event.getEntity()
    if (e.level.isClientSide() || !e.tags.contains('atheria_rallye_attend')) return
    event.setCanceled(true)
    e.setOrderedToSit(true)
  } catch (err) { }
})
