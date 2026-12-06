// Atheria - la base du joueur (Mika 6/12 : « une raison de revenir à la base : améliorations, stockage, défense contre
// les raids de zombies » ; « faim, soif et soins présents sans devenir une corvée : une fois qu'on a une base, la
// nourriture coûte moins d'efforts »).
// La base, c'est l'endroit où le joueur dort : son point de réapparition (lit, sac de couchage, hamac) dans l'île.
// Rien à apprendre : ce qui est construit autour du lit (12 blocs autour, de 4 sous le lit à 8 au-dessus) fait monter
// la base de niveau, et on le voit avec /base ou en rentrant chez soi (petite icône au-dessus de la barre d'objets).
//  1 Abri      : un lit.                                       faim -25 %
//  2 Campement : + 4 rangements (coffres, tonneaux, Sophisticated Storage) et de quoi cuisiner (marmite, four, feu de camp).
//                faim -40 %, soif -25 %, un demi-cœur rendu toutes les 30 s hors combat, raids possibles
//  3 Refuge    : + 8 terres cultivées et un point d'eau (chaudron, collecteur). faim -50 %, soif -40 %, soin toutes les 20 s,
//                un repas pris à la base cale plus (saturation +2), réapparition reposée
//  4 Bastion   : + défenses (24 blocs de murets, barrières, grilles ou fils barbelés) et 6 lumières.
//                mêmes bonus, raids mieux payés (x1,5)
// Les bonus comptent à moins de 32 blocs du lit. Le temps passé loin de la base reste aussi exigeant qu'avant.
// RAIDS : la nuit, un joueur dans sa base de niveau 2 ou plus (stade 2 ou plus, hors nuit de horde) peut voir arriver un
// groupe d'infectés qui a repéré la base : au plus un raid toutes les 48 h par base. Bannière, deux vagues qui marchent
// vers le lit ; tout tuer en moins de 6 minutes paye chaque joueur présent (règles multijoueur de Mika du 4/12 :
// crédit à tous, +1 infecté par joueur en plus, au plus +3). Les raids n'arrivent jamais quand personne n'est là :
// une base n'est jamais attaquée hors ligne, et les infectés ne cassent rien.
var BASE = {
  rayonBonus: 32,
  scan: { r: 12, bas: 4, haut: 8, validiteMs: 10 * 60 * 1000 },
  noms: ['', 'Abri', 'Campement', 'Refuge', 'Bastion'],
  faim: [0, 0.25, 0.40, 0.50, 0.50],
  soif: [0, 0, 0.25, 0.40, 0.40],
  soinTicks: [0, 0, 600, 400, 400],
  periode: 40,
  raid: {
    niveauMin: 2, stadeMin: 2, delaiMs: 48 * 3600 * 1000, chance: 0.12, verifTicks: 1200,
    distance: 34, vagues: 2, pauseVagueTicks: 600, dureeMs: 6 * 60 * 1000, rayonCredit: 48, abandon: 96,
    base: 3, parStade: 2, bons: [0, 6, 8, 10, 12, 14]
  },
  // [motif d'identifiant de bloc, catégorie]
  blocs: [
    [/(^|:)(chest|trapped_chest|barrel)$|^sophisticatedstorage:(chest|barrel|limited_barrel|shulker_box)|^supplementaries:(safe|sack)|_cabinet$|^farmersdelight:.*_cabinet$/, 'rangement'],
    [/^farmersdelight:(cooking_pot|stove|skillet)$|^minecraft:(furnace|smoker|campfire|soul_campfire)$|^create_?food:|^comforts:.*grill/, 'cuisine'],
    [/^minecraft:farmland$|^farmersdelight:rich_soil_farmland$/, 'culture'],
    [/^minecraft:(water_cauldron|cauldron)$|rain_?collector|^thirst:|^thirst_canteen:|well$/, 'eau'],
    [/_wall$|_fence$|^minecraft:iron_bars$|barbed|razor_wire|^create:.*_bars$/, 'defense'],
    [/^minecraft:(torch|wall_torch|lantern|soul_lantern|sea_lantern|glowstone|redstone_lamp|shroomlight|campfire)$|_lamp$|_lantern$|^create:.*lamp/, 'lumiere']
  ],
  seuils: { rangement: 4, cuisine: 1, culture: 8, eau: 1, defense: 24, lumiere: 6 },
  cache: {},
  raids: {}
}

function atheriaBaseLit(p) {
  try {
    var pos = p.getRespawnPosition()
    if (!pos || ('' + p.getRespawnDimension().location()) != 'minecraft:overworld') return null
    return { x: pos.getX(), y: pos.getY(), z: pos.getZ() }
  } catch (e) {
    return null
  }
}

function atheriaBaseCompter(level, lit) {
  var BP = Java.loadClass('net.minecraft.core.BlockPos$MutableBlockPos'), m = new BP()
  var n = { rangement: 0, cuisine: 0, culture: 0, eau: 0, defense: 0, lumiere: 0 }, vus = {}
  var S = BASE.scan
  for (var dx = -S.r; dx <= S.r; dx++) for (var dz = -S.r; dz <= S.r; dz++) for (var dy = -S.bas; dy <= S.haut; dy++) {
    m.set(lit.x + dx, lit.y + dy, lit.z + dz)
    var st = level.getBlockState(m)
    if (st.isAir()) continue
    var id = '' + st.getBlock().builtInRegistryHolder().key().location()
    var cat = vus[id]
    if (cat === undefined) {
      cat = null
      for (var i = 0; i < BASE.blocs.length; i++) if (BASE.blocs[i][0].test(id)) { cat = BASE.blocs[i][1]; break }
      vus[id] = cat
    }
    if (cat) n[cat]++
  }
  return n
}

function atheriaBaseNiveauDe(n) {
  var s = BASE.seuils
  var niv = 1
  if (n.rangement >= s.rangement && n.cuisine >= s.cuisine) niv = 2
  if (niv == 2 && n.culture >= s.culture && n.eau >= s.eau) niv = 3
  if (niv == 3 && n.defense >= s.defense && n.lumiere >= s.lumiere) niv = 4
  return niv
}

// { niveau, lit, n } ; force : nouveau relevé
function atheriaBaseEtat(p, force) {
  var lit = atheriaBaseLit(p), k = '' + p.username
  if (!lit) return { niveau: 0, lit: null, n: null }
  var c = BASE.cache[k], cle = lit.x + ',' + lit.y + ',' + lit.z
  if (!force && c && c.cle == cle && Date.now() - c.t < BASE.scan.validiteMs) return c.etat
  var level = p.server.overworld()
  if (!level.isLoaded(Java.loadClass('net.minecraft.core.BlockPos').containing(lit.x, lit.y, lit.z))) return c && c.cle == cle ? c.etat : { niveau: 1, lit: lit, n: null }
  var n = atheriaBaseCompter(level, lit)
  var etat = { niveau: atheriaBaseNiveauDe(n), lit: lit, n: n }
  BASE.cache[k] = { cle: cle, t: Date.now(), etat: etat }
  var avant = p.persistentData.getInt('atheria_base_niveau')
  p.persistentData.putInt('atheria_base_niveau', etat.niveau)
  if (etat.niveau > avant && avant > 0) {
    atheriaHudBanniere(p, 'info', 'Ta base', BASE.noms[etat.niveau], atheriaBaseBonusTexte(etat.niveau))
    if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'base_niveau_' + etat.niveau, 0)
  }
  return etat
}

function atheriaBaseBonusTexte(niv) {
  var t = ['', 'Dormir ici te garde moins affamé.',
    'Moins de faim et de soif ici, et tu récupères doucement. Les infectés peuvent repérer ta base la nuit.',
    'Encore moins de faim et de soif, un soin plus rapide, et un repas pris ici cale plus.',
    'Ta base tient : les raids repoussés ici rapportent davantage.']
  return t[niv] || ''
}

function atheriaBaseChez(p, etat) {
  if (!etat || !etat.lit || ('' + p.level.dimension) != 'minecraft:overworld') return false
  var dx = p.x - etat.lit.x, dz = p.z - etat.lit.z
  return dx * dx + dz * dz <= BASE.rayonBonus * BASE.rayonBonus && Math.abs(p.y - etat.lit.y) < 24
}

// ---------------------------------------------------------------- bonus faim / soif / soin
var BASE_THIRST = { att: undefined }
function atheriaBaseSoif(p) {
  if (BASE_THIRST.att === undefined) {
    try { BASE_THIRST.att = Java.loadClass('dev.ghen.thirst.foundation.common.capability.ModAttachment').PLAYER_THIRST } catch (e) { BASE_THIRST.att = null }
  }
  if (!BASE_THIRST.att) return null
  try { return p['getData(java.util.function.Supplier)'](BASE_THIRST.att) } catch (e) { return null }
}

// retire la part « r » de ce qui s'est accumulé depuis le dernier passage (la fatigue repart de zéro à chaque point perdu)
function atheriaBaseAlleger(d, cle, actuel, r, poser) {
  var avant = d.getFloat(cle)
  var garde = actuel
  if (d.contains(cle) && actuel >= avant) {
    garde = avant + (actuel - avant) * (1 - r)
    poser(garde)
  }
  d.putFloat(cle, garde)
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % BASE.periode != 21) return
  server.players.forEach(p => {
    try {
      if (!p.isAlive() || p.isSpectator() || p.isCreative()) return
      var d = p.persistentData, etat = atheriaBaseEtat(p, false)
      var chez = etat.niveau > 0 && atheriaBaseChez(p, etat)
      if (!chez) { d.remove('atheria_base_ex'); d.remove('atheria_base_sx'); d.putBoolean('atheria_base_chez', false); return }
      var niv = etat.niveau
      if (!d.getBoolean('atheria_base_chez')) {
        d.putBoolean('atheria_base_chez', true)
        var vu = d.getLong('atheria_base_annonce')
        if (Date.now() - vu > 10 * 60 * 1000) {
          d.putLong('atheria_base_annonce', Date.now())
          atheriaHudAction(p, 'minecraft:red_bed', 'Ta base : ' + BASE.noms[niv] + ' (niveau ' + niv + ' sur 4)', 'vert', niv / 4)
        }
      }
      var food = p.getFoodData()
      atheriaBaseAlleger(d, 'atheria_base_ex', food.getExhaustionLevel(), BASE.faim[niv], v => food.setExhaustion(v))
      var soif = BASE.soif[niv] > 0 ? atheriaBaseSoif(p) : null
      if (soif) atheriaBaseAlleger(d, 'atheria_base_sx', soif.getExhaustion(), BASE.soif[niv], v => soif.setExhaustion(v))
      var periode = BASE.soinTicks[niv]
      if (periode > 0 && server.tickCount % periode < BASE.periode && p.getHealth() < p.getMaxHealth() && food.getFoodLevel() >= 6) {
        var calme = p.getLastHurtByMobTimestamp() <= 0 || p.tickCount - p.getLastHurtByMobTimestamp() > 400
        // un joueur à terre ne se relève pas grâce à la base : il faut qu'on vienne le soigner
        var aTerre = typeof atheriaATerre === 'function' && atheriaATerre(p)
        if (calme && !aTerre && !p.isSleeping()) p.heal(1)
      }
    } catch (e) {
      console.error('[Atheria base] ' + p.username + ' : ' + e)
    }
  })
})

// un repas pris à la base (Refuge ou mieux) cale plus
ItemEvents.foodEaten(event => {
  var p = event.player
  if (!p || p.level.isClientSide()) return
  var etat = atheriaBaseEtat(p, false)
  if (etat.niveau < 3 || !atheriaBaseChez(p, etat)) return
  var food = p.getFoodData()
  food.setSaturation(Math.min(food.getFoodLevel(), food.getSaturationLevel() + 2))
})

// réapparition reposée au Refuge
PlayerEvents.respawned(event => {
  var p = event.player
  p.server.scheduleInTicks(20, () => {
    var etat = atheriaBaseEtat(p, false)
    if (etat.niveau >= 3 && atheriaBaseChez(p, etat)) {
      p.potionEffects.add('minecraft:regeneration', 200, 0, false, false)
      p.potionEffects.add('minecraft:saturation', 40, 0, false, false)
    }
  })
})

// ---------------------------------------------------------------- /base
function atheriaBaseMontrer(p) {
  var etat = atheriaBaseEtat(p, true)
  if (etat.niveau == 0) {
    atheriaHudNoteDemandee(p, 'Ta base', 'Tu n\'as pas encore de base. Dors dans un lit ou un sac de couchage : l\'endroit devient ta base, et ce que tu construis autour la fait grandir.', '')
    return 1
  }
  var n = etat.n || { rangement: 0, cuisine: 0, culture: 0, eau: 0, defense: 0, lumiere: 0 }, s = BASE.seuils
  var ok = (v, seuil) => (v >= seuil ? '[fait] ' : '[' + v + '/' + seuil + '] ')
  var lignes = [
    BASE.noms[etat.niveau] + ', niveau ' + etat.niveau + ' sur 4. ' + atheriaBaseBonusTexte(etat.niveau),
    ok(n.rangement, s.rangement) + 'rangements autour du lit',
    ok(n.cuisine, s.cuisine) + 'de quoi cuisiner',
    ok(n.culture, s.culture) + 'terres cultivées',
    ok(n.eau, s.eau) + 'point d\'eau',
    ok(n.defense, s.defense) + 'murets, barrières ou barbelés',
    ok(n.lumiere, s.lumiere) + 'lumières'
  ]
  atheriaHudNoteDemandee(p, 'Ta base : ' + BASE.noms[etat.niveau], lignes.join('\n'), etat.niveau + '/4')
  return 1
}

ServerEvents.commandRegistry(event => {
  var Commands = event.commands
  event.register(Commands.literal('base').executes(ctx => ctx.source.player ? atheriaBaseMontrer(ctx.source.player) : 0))
  event.register(Commands.literal('atheria_base').requires(s => s.hasPermission(2))
    .then(Commands.literal('raid').executes(ctx => { var p = ctx.source.player; return p ? (atheriaRaidLancer(p, atheriaBaseEtat(p, true), true) ? 1 : 0) : 0 })))
})

// ---------------------------------------------------------------- raids
var RAID_MOBS = [
  // [entité, stade mini, poids]
  ['spore:inf_human', 1, 6], ['minecraft:zombie', 1, 5], ['spore:inf_villager', 1, 4],
  ['spore:inf_husk', 2, 3], ['spore:inf_wanderer', 2, 2], ['spore:inf_pillager', 3, 2], ['spore:leaper', 3, 1], ['spore:spitter', 4, 1]
]

function atheriaRaidTirer(stade) {
  var l = RAID_MOBS.filter(m => m[1] <= stade), tot = 0
  l.forEach(m => tot += m[2])
  var r = Math.random() * tot
  for (var i = 0; i < l.length; i++) { r -= l[i][2]; if (r <= 0) return l[i][0] }
  return l[0][0]
}

function atheriaRaidPresents(server, lit) {
  var l = [], r2 = BASE.raid.rayonCredit * BASE.raid.rayonCredit
  server.overworld().getPlayers().forEach(q => {
    if (q.isAlive() && !q.isSpectator() && q.distanceToSqr(lit.x, lit.y, lit.z) <= r2) l.push(q)
  })
  return l
}

function atheriaRaidPoint(level, lit) {
  var BP = Java.loadClass('net.minecraft.core.BlockPos'), HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  for (var essai = 0; essai < 12; essai++) {
    var a = Math.random() * Math.PI * 2
    var x = Math.floor(lit.x + Math.cos(a) * BASE.raid.distance), z = Math.floor(lit.z + Math.sin(a) * BASE.raid.distance)
    if (!level.isLoaded(BP.containing(x, 64, z))) continue
    var y = level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z)
    if (Math.abs(y - lit.y) > 16) continue
    if (!level.getFluidState(BP.containing(x, y - 1, z)).isEmpty()) continue
    if (typeof atheriaZoneSure === 'function' && atheriaZoneSure(level, x, z)) continue
    return { x: x + 0.5, y: y, z: z + 0.5, cote: ['l\'est', 'le sud', 'l\'ouest', 'le nord'][Math.round(a / (Math.PI / 2)) % 4] }
  }
  return null
}

function atheriaRaidLancer(p, etat, force) {
  var server = p.server, k = '' + p.uuid
  if (BASE.raids[k]) return false
  if (!force) {
    if (etat.niveau < BASE.raid.niveauMin || !atheriaBaseChez(p, etat)) return false
    if ((typeof atheriaStadeLu === 'function' ? atheriaStadeLu(p) : 1) < BASE.raid.stadeMin) return false
    if (typeof atheriaHordeActive === 'function' && atheriaHordeActive(server)) return false
    if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return false
    if (Date.now() - p.persistentData.getLong('atheria_raid_dernier') < BASE.raid.delaiMs) return false
    if (typeof atheriaZoneSure === 'function' && atheriaZoneSure(p.level, etat.lit.x, etat.lit.z)) return false
  }
  var pt = atheriaRaidPoint(server.overworld(), etat.lit)
  if (!pt) return false
  p.persistentData.putLong('atheria_raid_dernier', Date.now())
  var raid = { proprio: k, nom: '' + p.username, lit: etat.lit, niveau: etat.niveau, pt: pt, debut: Date.now(), vague: 0, tag: 'atheria_raid_' + k.substring(0, 8), fini: false }
  BASE.raids[k] = raid
  atheriaRaidPresents(server, etat.lit).forEach(q => atheriaHudBanniere(q, 'danger', 'Raid', 'Ils ont trouvé la base',
    'Des infectés arrivent par ' + pt.cote + '. Repousse-les avant qu\'ils se dispersent : chaque survivant présent sera payé.'))
  atheriaRaidVague(server, raid)
  return true
}

function atheriaRaidVague(server, raid) {
  if (raid.fini) return
  var level = server.overworld(), presents = atheriaRaidPresents(server, raid.lit)
  var stade = 1
  presents.forEach(q => { var s = typeof atheriaStadeLu === 'function' ? atheriaStadeLu(q) : 1; if (s > stade) stade = s })
  var n = BASE.raid.base + BASE.raid.parStade * Math.min(5, stade) + Math.min(3, Math.max(0, presents.length - 1))
  raid.vague++
  for (var i = 0; i < n; i++) {
    var m = level.createEntity(atheriaRaidTirer(stade))
    if (!m) continue
    m.setPos(raid.pt.x + (Math.random() - 0.5) * 6, raid.pt.y, raid.pt.z + (Math.random() - 0.5) * 6)
    m.addTag('atheria_raid')
    m.addTag(raid.tag)
    m.setPersistenceRequired && m.setPersistenceRequired()
    m.spawn()
  }
  atheriaRaidGuider(server, raid)
  if (raid.vague < BASE.raid.vagues) server.scheduleInTicks(BASE.raid.pauseVagueTicks, () => atheriaRaidVague(server, raid))
}

function atheriaRaidMobs(level, raid) {
  var l = []
  level.getEntities().forEach(e => { if (e.tags.contains(raid.tag) && e.isAlive()) l.push(e) })
  return l
}

function atheriaRaidGuider(server, raid) {
  var level = server.overworld()
  atheriaRaidMobs(level, raid).forEach(m => {
    if (m.getTarget && m.getTarget() != null) return
    var proche = null, dmin = 1e9
    level.getPlayers().forEach(q => { var d = q.distanceToSqr(m); if (q.isAlive() && !q.isCreative() && d < dmin) { dmin = d; proche = q } })
    if (proche && dmin < 18 * 18) m.setTarget(proche)
    else m.getNavigation().moveTo(raid.lit.x + 0.5, raid.lit.y, raid.lit.z + 0.5, 1.0)
  })
}

function atheriaRaidFin(server, raid, gagne) {
  raid.fini = true
  delete BASE.raids[raid.proprio]
  var level = server.overworld()
  atheriaRaidMobs(level, raid).forEach(m => m.discard())
  var presents = atheriaRaidPresents(server, raid.lit)
  if (!gagne) {
    presents.forEach(q => atheriaHudAction(q, 'minecraft:zombie_head', 'Les infectés du raid se sont dispersés.', 'ambre'))
    return
  }
  presents.forEach(q => {
    var stade = typeof atheriaStadeLu === 'function' ? Math.max(1, atheriaStadeLu(q)) : 1
    var bons = Math.round(BASE.raid.bons[Math.min(5, stade)] * (raid.niveau >= 4 ? 1.5 : 1))
    atheriaEcoDonner(q, bons, 'raid')
    if (typeof atheriaAoAvancer === 'function') atheriaAoAvancer(q, 'raid', 1)
    atheriaHudBanniere(q, 'fin', 'Raid repoussé', 'La base tient', bons + ' bons CAF' + (q.username != raid.nom ? ' pour avoir défendu la base de ' + raid.nom + '.' : '.'))
  })
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:red_bed', raid.nom + ' a repoussé un raid d\'infectés sur sa base.', 'vert', raid.nom)
}

ServerEvents.tick(event => {
  var server = event.server
  // suivi des raids en cours
  if (server.tickCount % 100 == 63) {
    Object.keys(BASE.raids).forEach(k => {
      var raid = BASE.raids[k]
      var proprio = server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(k))
      // propriétaire parti (déconnecté ou loin) : le raid se disperse sans payer
      if (!proprio || !proprio.isAlive() && Date.now() - raid.debut > 30000 || proprio.distanceToSqr(raid.lit.x, raid.lit.y, raid.lit.z) > BASE.raid.abandon * BASE.raid.abandon) { atheriaRaidFin(server, raid, false); return }
      if (Date.now() - raid.debut > BASE.raid.dureeMs) { atheriaRaidFin(server, raid, false); return }
      var vivants = atheriaRaidMobs(server.overworld(), raid).length
      if (vivants == 0 && raid.vague >= BASE.raid.vagues) { atheriaRaidFin(server, raid, true); return }
      atheriaRaidGuider(server, raid)
    })
  }
  // nouveaux raids, la nuit
  if (server.tickCount % BASE.raid.verifTicks != 444) return
  var h = server.overworld().getDayTime() % 24000
  if (h < 13500 || h > 21500) return
  server.players.forEach(p => {
    try {
      if (Math.random() >= BASE.raid.chance) return
      atheriaRaidLancer(p, atheriaBaseEtat(p, false), false)
    } catch (e) {
      console.error('[Atheria raid] ' + p.username + ' : ' + e)
    }
  })
})

// après un redémarrage, les infectés d'un ancien raid ne restent pas
ServerEvents.loaded(event => {
  BASE.raids = {}
  event.server.scheduleInTicks(200, () => {
    var n = 0
    event.server.overworld().getEntities().forEach(e => { if (e.tags.contains('atheria_raid')) { e.discard(); n++ } })
    if (n > 0) console.info('[Atheria raid] ' + n + ' infectés d\'un ancien raid retirés')
  })
})

PlayerEvents.loggedOut(event => { delete BASE.cache['' + event.player.username] })
