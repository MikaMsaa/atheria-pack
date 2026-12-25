// Atheria - le lien avec un Zamani apprivoisé (bêta du 20/12, Mika : « il faut s'assurer que la mécanique d'apprivoisement
// est correcte. Il faut se rapprocher du niveau d'Ice and Fire avec les dragons concernant cette mécanique »).
// Avant : une fois apprivoisé, l'animal suivait et se montait, c'est tout. Rien ne disait qu'il a un menu d'ordres et un
// sac (Jurassic Reborn), on ne pouvait ni l'appeler ni savoir où il était, il mourait de faim ou sous les balles de son
// maître sans prévenir.
// Maintenant :
//  - à l'apprivoisement, il porte un nom (« Gallimimus de Mika »), le joueur reçoit un sifflet (le premier seulement) et
//    une note du carnet avec tous les gestes ;
//  - le sifflet (atheria:sifflet_zamani, 1 os + 1 ficelle) : clic droit, tes Zamani à portée de voix (96 blocs) se
//    réveillent et viennent ; ceux qui sont à plus de 24 blocs arrivent derrière toi. Accroupi : « reste ici » ;
//  - /zamani : l'état de tes animaux (vie, faim, soif, croissance, ordre, distance) ; /zamani nom <nom> : nommer celui
//    qui est devant toi ;
//  - le maître est prévenu quand son animal est attaqué, a faim ou soif, ou meurt (avec le lieu) ;
//  - ni le maître ni son alliance ne peuvent le blesser, et il ne les blesse pas ; ses coups sur un autre joueur suivent
//    la protection des débutants, comme ceux de son maître.
var ZLIEN = {
  voix: 96,            // portée du sifflet
  marche: 24,          // au-delà, il arrive derrière le joueur au lieu de marcher
  reposSec: 4,         // entre deux coups de sifflet
  alerteAttaqueSec: 30,
  alerteFaimMin: 10,
  periode: 100,        // ticks entre deux coups d'œil aux animaux apprivoisés
  Ordre: null, vus: {}, attaque: {}, faim: {}
}

function zamaniLienOrdre(nom) {
  if (!ZLIEN.Ordre) ZLIEN.Ordre = Java.loadClass('net.vit.jurassicreborn.common.entities.DinosaurEntity$Order')
  return ZLIEN.Ordre.valueOf(nom)
}

// le maître d'un Zamani (texte de son identifiant), '' s'il est sauvage ou si ce n'est pas un dinosaure
function zamaniLienMaitre(m) {
  try {
    // isCarcass : seulement les dinosaures (une fléchette du même mod a aussi un getOwner, son tireur)
    if (!m || ('' + m.type).indexOf('jurassicreborn:') != 0 || typeof m.getOwner != 'function' || typeof m.isCarcass != 'function') return ''
    var o = m.getOwner()
    return o == null ? '' : String(o)
  } catch (e) { return '' }
}

function zamaniLienMiens(p) {
  var l = [], moi = String(p.uuid)
  p.server.overworld().getEntities().forEach(m => { if (m.isAlive() && zamaniLienMaitre(m) == moi && !m.isCarcass()) l.push(m) })
  return l
}

function zamaniLienNom(z) {
  try { if (z.hasCustomName()) return String(z.getCustomName().getString()) } catch (e) { }
  var e = zamaniEspece(z.getEncodeId())
  return e ? e[1] : 'Zamani'
}

function zamaniLienJoueur(server, uuid) {
  try { return server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(uuid)) } catch (e) { return null }
}

// ---------------------------------------------------------------- à l'apprivoisement
NativeEvents.onEvent('fr.atheria.zamani.ApprivoiseEvent', event => {
  try {
    var p = event.getPlayer(), d = event.getDinosaur(), e = zamaniEspece(d.getEncodeId())
    if (!d.hasCustomName()) d.setCustomName(Text.of((e ? e[1] : 'Zamani') + ' de ' + p.username))
    var premier = !p.persistentData.getBoolean('atheria_zamani_sifflet')
    if (premier) {
      p.persistentData.putBoolean('atheria_zamani_sifflet', true)
      p.give('atheria:sifflet_zamani')
    }
    // après la bannière de l'apprivoisement : la note du carnet avec tous les gestes
    p.server.scheduleInTicks(120, () => {
      if (!p.isAlive()) return
      atheriaHudNote(p, 'Ton Zamani', 'Main vide, clic droit : ses ordres (te suivre, rester, aller libre). Accroupi, clic droit : son sac, quand il est adulte. ' +
        (e && e[5] ? 'Selle en main : le monter. ' : '') + 'Sifflet : il vient ; accroupi, il reste. Nourris-le quand il a faim. /zamani donne l\'état de tes animaux, /zamani nom le sien.' +
        (premier ? ' Un sifflet est dans ton sac.' : ''), 'Zamani')
    })
  } catch (err) { console.warn('[Atheria Zamani] lien, apprivoisé : ' + err) }
})

// ---------------------------------------------------------------- le sifflet
ItemEvents.rightClicked('atheria:sifflet_zamani', event => {
  var p = event.player
  if (!p || p.level.isClientSide()) return
  try {
    var data = p.persistentData, now = Date.now()
    if (now - data.getLong('atheria_sifflet') < ZLIEN.reposSec * 1000) return
    data.putLong('atheria_sifflet', now)
    try { p.getCooldowns().addCooldown(event.item.getItem(), ZLIEN.reposSec * 20) } catch (x) { }
    var reste = p.isShiftKeyDown(), server = p.server, level = p.level
    // deux notes montantes pour « viens », une note basse pour « reste »
    server.runCommandSilent('execute at ' + p.username + ' run playsound minecraft:block.note_block.flute player @a[distance=..48] ~ ~ ~ 2 ' + (reste ? 0.9 : 1.5))
    if (!reste) server.scheduleInTicks(4, () => server.runCommandSilent('execute at ' + p.username + ' run playsound minecraft:block.note_block.flute player @a[distance=..48] ~ ~ ~ 2 1.9'))
    if (String(level.dimension) != 'minecraft:overworld') return
    var miens = zamaniLienMiens(p), faits = 0, loin = 0
    var v = p.getLookAngle(), n = Math.max(0.01, Math.sqrt(v.x() * v.x() + v.z() * v.z()))
    miens.forEach(z => {
      var dist = Math.sqrt(z.distanceToSqr(p))
      if (dist > ZLIEN.voix) { loin++; return }
      if (z.isVehicle()) return
      if (reste) {
        if (dist > ZLIEN.marche) return
        z.setFieldOrder(zamaniLienOrdre('SIT')); faits++
        return
      }
      if (z.isSleeping()) z.setSleeping(false)
      z.setFieldOrder(zamaniLienOrdre('FOLLOW'))
      z.setTarget(null)
      var e = zamaniEspece(z.getEncodeId())
      if (dist > ZLIEN.marche && !(e && e[2] == 'eau')) {
        // derrière le joueur, à 3-5 blocs, au sol ; pas de place : il vient à pied
        var x = Math.floor(p.x - v.x() / n * (3 + faits)), zz = Math.floor(p.z - v.z() / n * (3 + faits))
        var y = atheriaSolAHauteur(level, x, Math.floor(p.y), zz, 4, 3)
        if (y != -9999) { z.teleportTo(x + 0.5, y, zz + 0.5); z.getNavigation().stop() }
        else z.getNavigation().moveTo(p, 1.3)
      } else z.getNavigation().moveTo(p, 1.3)
      faits++
    })
    var texte
    if (!miens.length) texte = 'Aucun Zamani ne répond. Apprivoise-en un : il viendra à ton sifflet.'
    else if (reste) texte = faits ? faits + ' Zamani ' + (faits > 1 ? 'restent' : 'reste') + ' ici. Siffle pour ' + (faits > 1 ? 'les' : 'le') + ' rappeler.' : 'Aucun de tes Zamani n\'est assez près pour rester ici (24 blocs).'
    else texte = (faits ? faits + ' Zamani ' + (faits > 1 ? 'arrivent' : 'arrive') + '.' : 'Aucun de tes Zamani ne t\'entend.') + (loin ? ' ' + loin + ' trop loin (plus de ' + ZLIEN.voix + ' blocs) : /zamani dit où.' : '')
    atheriaHudAction(p, 'atheria:sifflet_zamani', texte, faits ? 'vert' : 'ambre')
  } catch (err) { console.warn('[Atheria Zamani] sifflet : ' + err) }
})

// ---------------------------------------------------------------- /zamani
function zamaniLienEtat(p, z) {
  var m = z.getMetabolism(), l = []
  l.push('vie ' + Math.round(100 * z.getHealth() / Math.max(1, z.getMaxHealth())) + ' %')
  if (m.isStarving()) l.push('affamé'); else if (m.isHungry()) l.push('a faim')
  if (m.isDehydrated()) l.push('assoiffé'); else if (m.isThirsty()) l.push('a soif')
  var age = z.getAgePercentage()
  if (age < 100) l.push('croissance ' + age + ' %')
  var o = '' + z.getOrder()
  l.push(z.isSleeping() ? 'dort' : o == 'SIT' ? 'reste' : o == 'FOLLOW' ? 'te suit' : 'libre')
  var dist = Math.round(Math.sqrt(z.distanceToSqr(p)))
  l.push(dist <= ZLIEN.voix ? 'à ' + dist + ' blocs' : 'en X ' + Math.round(z.x) + ', Z ' + Math.round(z.z))
  return zamaniLienNom(z) + ' : ' + l.join(', ') + '.'
}

// celui qui est devant le joueur, à 8 blocs au plus (le plus proche de l'axe du regard)
function zamaniLienVise(p) {
  var v = p.getLookAngle(), best = null, bs = 0.7
  zamaniLienMiens(p).forEach(z => {
    var dx = z.x - p.x, dy = z.y + z.getBbHeight() / 2 - p.getEyeY(), dz = z.z - p.z, n = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (n > 8 + z.getBbWidth()) return
    var s = n < 0.5 ? 1 : (dx * v.x() + dy * v.y() + dz * v.z()) / n
    if (s > bs) { bs = s; best = z }
  })
  return best
}

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('zamani')
    .executes(ctx => {
      var p = ctx.source.player
      if (!p) return 0
      var miens = zamaniLienMiens(p)
      if (!miens.length) { atheriaHudNoteDemandee(p, 'Tes Zamani', 'Aucun près d\'ici. Un Zamani s\'apprivoise en le nourrissant à la main ; les carnivores doivent d\'abord être endormis d\'une fléchette tranquillisante. Le carnet donne le nombre de repas de chaque espèce.', 'Zamani'); return 1 }
      atheriaHudNoteDemandee(p, 'Tes Zamani', miens.slice(0, 5).map(z => zamaniLienEtat(p, z)).join(' ') + (miens.length > 5 ? ' Et ' + (miens.length - 5) + ' de plus.' : ''), miens.length + (miens.length > 1 ? ' animaux' : ' animal'))
      return 1
    })
    .then(C.literal('nom').then(C.argument('nom', A.GREEDY_STRING.create(event)).executes(ctx => {
      var p = ctx.source.player
      if (!p) return 0
      var nom = String(A.GREEDY_STRING.getResult(ctx, 'nom')).replace(/[^A-Za-zÀ-ÿ0-9 '\-]/g, '').trim().substring(0, 24)
      var z = zamaniLienVise(p)
      if (!z) { atheriaHudActionDemandee(p, 'minecraft:name_tag', 'Mets-toi devant ton Zamani, à quelques pas, et regarde-le.', 'ambre'); return 0 }
      if (nom.length < 2) { atheriaHudActionDemandee(p, 'minecraft:name_tag', 'Un nom de 2 à 24 lettres.', 'ambre'); return 0 }
      z.setCustomName(Text.of(nom))
      atheriaHudActionDemandee(p, 'minecraft:name_tag', 'Il s\'appelle maintenant ' + nom + '.', 'vert')
      return 1
    }))))
})

// ---------------------------------------------------------------- coups : maître, alliance, autres joueurs
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (v.level.isClientSide()) return
    var a = event.getSource().actual
    if (!a || a == v) return
    var mv = zamaniLienMaitre(v)
    if (mv) {
      // le Zamani de quelqu'un est blessé
      if (a.isPlayer() && (String(a.uuid) == mv || atheriaAlliance(a).id == zamaniLienAlliance(v.level.getServer(), mv))) { event.setCanceled(true); return }
      var server = v.level.getServer(), cle = '' + v.getId(), now = Date.now()
      if (!(now - ZLIEN.attaque[cle] < ZLIEN.alerteAttaqueSec * 1000)) {
        ZLIEN.attaque[cle] = now
        var m = zamaniLienJoueur(server, mv)
        if (m && m.distanceToSqr(v) > 12 * 12) atheriaHudAction(m, 'minecraft:bone', zamaniLienNom(v) + ' est attaqué, à ' + Math.round(Math.sqrt(m.distanceToSqr(v))) + ' blocs.', 'rouge')
      }
      return
    }
    var ma = zamaniLienMaitre(a)
    if (!ma || !v.isPlayer()) return
    // le Zamani de quelqu'un blesse un joueur
    var maitre = zamaniLienJoueur(v.level.getServer(), ma)
    if (String(v.uuid) == ma || atheriaAlliance(v).id == zamaniLienAlliance(v.level.getServer(), ma) || (maitre && typeof atheriaPvpBloque === 'function' && atheriaPvpBloque(v, maitre))) {
      event.setCanceled(true)
      try { a.setTarget(null) } catch (x) { }
    }
  } catch (err) { }
})

// l'alliance du maître, même déconnecté
function zamaniLienAlliance(server, uuid) {
  try {
    var api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api()
    var t = api.getManager().getTeamForPlayerID(Java.loadClass('java.util.UUID').fromString(uuid))
    if (t.isPresent() && !t.get().isPlayerTeam()) return String(t.get().getId())
  } catch (e) { }
  return uuid
}

// ---------------------------------------------------------------- veille : faim, soif, mort
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % ZLIEN.periode != 57 || server.players.isEmpty()) return
  try {
    var now = Date.now(), vivants = {}
    server.overworld().getEntities().forEach(z => {
      var mz = zamaniLienMaitre(z)
      if (!mz) return
      var cle = '' + z.uuid
      if (z.isCarcass() || !z.isAlive()) {
        if (z.persistentData.getBoolean('AtheriaDeuil')) return
        z.persistentData.putBoolean('AtheriaDeuil', true)
        var m = zamaniLienJoueur(server, mz)
        if (m) atheriaHudBanniere(m, 'danger', 'Zamani', zamaniLienNom(z) + ' est mort', 'En X ' + Math.round(z.x) + ', Z ' + Math.round(z.z) + '.')
        return
      }
      vivants[cle] = true
      var met = z.getMetabolism()
      if (!(met.isHungry() || met.isThirsty()) || now - (ZLIEN.faim[cle] || 0) < ZLIEN.alerteFaimMin * 60000) return
      var m2 = zamaniLienJoueur(server, mz)
      if (!m2) return
      ZLIEN.faim[cle] = now
      var e = zamaniEspece(z.getEncodeId()), faim = met.isHungry()
      atheriaHudAction(m2, faim ? 'minecraft:bone' : 'minecraft:potion', zamaniLienNom(z) + (faim ? ' a faim : ' + (e && e[3] == 'AGGRESSIVE' ? 'de la viande' : 'des plantes') + ' à la main.' : ' a soif : mène-le à l\'eau, ou une bouteille d\'eau à la main.'), 'ambre')
    })
    Object.keys(ZLIEN.faim).forEach(k => { if (!vivants[k]) delete ZLIEN.faim[k] })
  } catch (err) { console.warn('[Atheria Zamani] veille : ' + err) }
})

ServerEvents.recipes(event => {
  event.shapeless('atheria:sifflet_zamani', ['minecraft:bone', 'minecraft:string']).id('atheria:sifflet_zamani')
})
