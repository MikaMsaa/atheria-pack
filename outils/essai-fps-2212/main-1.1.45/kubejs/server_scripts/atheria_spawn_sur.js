// Atheria - zone sûre du spawn (Mika 4/12 : ni faim ni soif au hameau, aucun monstre à moins de 32 blocs) (Mika 24/11 : « le spawn n'est pas du tout protégé, les mobs hostiles y spawnent,
// on peut prendre des dégâts »). Hameau d'arrivée autour du point d'apparition 2407 66 -2759, toute hauteur, surface seulement.
// Dans la zone : 1) aucun monstre n'apparaît (naturel, hordes, infectés Spore, cages, œufs, commandes) ;
// 2) un monstre qui y entre est retiré sans butin ; 3) les joueurs n'y prennent aucun dégât (chute, mobs, PvP, gaz,
// éboulements, First Aid compris). /kill et le vide restent actifs (outils d'admin).
// Retours des testeurs du 25/11 (Mika : « les zones safes doivent être vraiment safe », Longoni « aucun mob ne doit y
// spawn, même les mobs passifs ») : même règle dans l'enceinte de Longoni, sans aucune créature (animaux compris), et
// aucun dégât venu d'un monstre. Les habitants, PNJ, villageois, véhicules et objets ne sont jamais touchés.
var SPAWN_SUR = { x1: 2384, x2: 2444, z1: -2786, z2: -2726, compteur: 0 }
var ZONES_SURES = [
  // hameau d'arrivée : joueurs invulnérables, aucune créature
  { nom: 'hameau', rects: [[2384, -2786, 2444, -2726]], invulnerable: true },
  // Longoni, dans les murs (mêmes rectangles que ses habitants, atheria_habitants_longoni.js)
  // Longoni, dans l'enceinte de 3 blocs (fil carte 25/11, provisoire : essai en jeu le soir même)
  // Bêta du 5/12 (Mika : « on arrive quand même à prendre des dégâts (chutes, plantes) dans Longoni ») : comme au hameau,
  // les joueurs n'y prennent plus aucun dégât (chute, plantes, feu, noyade, PvP, First Aid compris).
  { nom: 'longoni', rects: [[2315, -3141, 2623, -2969], [2440, -2968, 2535, -2961], [2536, -2968, 2623, -2964]], invulnerable: true },
  // abords de Longoni (bêta du 5/12 : « aucun mob hostile ne doit spawn dans l'enceinte ») : 32 blocs autour des murs,
  // aucun monstre n'apparaît et celui qui y entre est retiré, comme autour du hameau ; les animaux restent
  { nom: 'longoni_abords', rects: [[2283, -3173, 2655, -2929]], invulnerable: false, monstresSeulement: true },
  // chemin sûr du hameau à la porte du district, le long de la RN1 éclairée : aucun monstre, les animaux restent
  { nom: 'chemin_rn1', rects: [[2418, -2800, 2462, -2725], [2440, -2845, 2490, -2800], [2470, -2915, 2505, -2845], [2440, -2957, 2535, -2915]],
    invulnerable: false, monstresSeulement: true },
  // abords du hameau (Mika 4/12 : « les mobs hostiles ne pourront jamais approcher le hameau ni y spawn ») :
  // 32 blocs autour du hameau, aucun monstre n'y apparaît et celui qui y entre est retiré ; les animaux restent
  { nom: 'hameau_abords', rects: [[2352, -2818, 2476, -2694]], invulnerable: false, monstresSeulement: true }
]

function atheriaZoneSure(level, x, z) {
  if (('' + level.dimension) !== 'minecraft:overworld') return null
  for (var i = 0; i < ZONES_SURES.length; i++) {
    var zs = ZONES_SURES[i]
    for (var j = 0; j < zs.rects.length; j++) {
      var r = zs.rects[j]
      if (x >= r[0] && x < r[2] + 1 && z >= r[1] && z < r[3] + 1) return zs
    }
  }
  return null
}

function atheriaDansSpawnSur(level, x, z) {
  var zs = atheriaZoneSure(level, x, z)
  return zs != null && zs.invulnerable
}

// Créature retirée des zones sûres : tout être vivant non joueur (monstres, animaux, poissons, chauves-souris…),
// sauf les PNJ (Easy NPC, villageois, gardes) et les entités marquées par Atheria
var ZONES_SURES_GARDES = /^(easy_npc|guardvillagers|atheria_accueil):|^minecraft:(villager|wandering_trader|armor_stand)$/
function atheriaCreatureInterdite(e) {
  try {
    if (e == null || e.isPlayer() || !e.isLiving()) return false
    if (ZONES_SURES_GARDES.test('' + e.type)) return false
    if (e.tags.contains('ahab') || e.tags.contains('atheria_pnj')) return false
    // un animal apprivoisé (le chien gardé à la porte du district, un chat, un cheval) entre avec son joueur
    if (typeof e.getOwnerUUID == 'function' && e.getOwnerUUID() != null) return false
    // un Zamani apprivoisé aussi (Jurassic Reborn range son maître ailleurs : getOwner). Avant le 20/12 il était retiré
    // du monde dès qu'il suivait son joueur dans le hameau ou le district.
    if (('' + e.type).indexOf('jurassicreborn:') == 0 && typeof e.getOwner == 'function' && e.getOwner() != null) return false
    return true
  } catch (err) {
    return false
  }
}

// soirée live (« La fermeture des portes ») : la horde a le droit de passer sur le chemin sûr de la RN1, jamais dans les murs
// 22/12, soirée du récit « La sirène » (« Horde au mur est ! ») : sa horde était retirée à 32 blocs du mur, sous les yeux des
// défenseurs. Elle a le droit de venir jusqu'au pied du mur de Longoni : jamais dans les murs, sur le chemin sûr ni au hameau.
function atheriaLiveExempte(e, zs) {
  try {
    return e.tags.contains('atheria_live') || (zs != null && zs.nom == 'longoni_abords' && e.tags.contains('atheria_horde'))
  } catch (err) { return false }
}

// « L'attaque de Longoni » (atheria_live_siege.js, Mika 12/12 : « durant ce temps les zombies pourront spawn proche de la
// ville, mais pas à l'intérieur ») : pendant le compte à rebours et l'attaque, les abords de Longoni ne sont plus interdits
// aux monstres ; pendant l'attaque seulement, le chemin de la RN1 non plus. L'intérieur des murs et le hameau ne changent pas.
function atheriaZoneRouverte(zs) {
  try {
    if (zs.nom == 'longoni_abords') return typeof atheriaSiegeAbordsOuverts === 'function' && atheriaSiegeAbordsOuverts()
    if (zs.nom == 'chemin_rn1') return typeof atheriaSiegeCheminOuvert === 'function' && atheriaSiegeCheminOuvert()
  } catch (err) { }
  return false
}

// Monstre = catégorie MONSTER (vanilla, Spore, hordes) ; joueurs, PNJ, animaux et véhicules ne sont jamais touchés
function atheriaEstMonstre(e) {
  try {
    if (e == null || e.isPlayer()) return false
    return e.isMonster() // KubeJS : catégorie non amicale = MONSTER
  } catch (err) {
    return false
  }
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
  var level = event.getLevel()
  if (level.isClientSide()) return
  var e = event.getEntity()
  var zs = atheriaZoneSure(level, e.x, e.z)
  if (zs == null) return
  if (zs.monstresSeulement ? !atheriaZoneRouverte(zs) && atheriaEstMonstre(e) && !atheriaLiveExempte(e, zs) : atheriaCreatureInterdite(e)) event.setCanceled(true)
})

// aucun dégât venu d'un monstre (flèche tirée de dehors comprise) pour un joueur dans une zone sûre
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  var v = event.getEntity()
  if (!v.isPlayer() || v.level.isClientSide() || atheriaZoneSure(v.level, v.x, v.z) == null) return
  var src = event.getSource(), a = src.actual
  var zv = atheriaZoneSure(v.level, v.x, v.z)
  if (a != null && atheriaEstMonstre(a) && !(zv.monstresSeulement && (atheriaLiveExempte(a, zv) || atheriaZoneRouverte(zv)))) event.setCanceled(true)
})

// Joueurs : invulnérables tant qu'ils sont dans la zone (bloque aussi First Aid, qui répartit les dégâts avant les
// événements de dégâts). Le drapeau n'est retiré qu'aux joueurs à qui la zone l'a donné (marque atheria_spawn_sur).
ServerEvents.tick(event => {
  if (event.server.tickCount % 4 != 1) return // 5 fois par seconde suffit (test de charge 6/12)
  event.server.players.forEach(p => {
    if (p.isSpectator() || p.isCreative()) return
    var dedans = atheriaDansSpawnSur(p.level, p.x, p.z)
    var marque = p.persistentData.getBoolean('atheria_spawn_sur')
    if (dedans) {
      if (!p.isInvulnerable()) p.setInvulnerable(true)
      if (!marque) p.persistentData.putBoolean('atheria_spawn_sur', true)
    } else if (marque) {
      p.persistentData.remove('atheria_spawn_sur')
      if (!ARRIVEE.attente[p.username] && !(typeof atheriaCineProtege == 'function' && atheriaCineProtege(p))) p.setInvulnerable(false)
    }
  })
})

// Hameau (Mika 4/12) : ni faim ni soif ne baissent tant que le joueur y est (fatigue remise à zéro à chaque tick,
// faim vanilla et soif de Thirst Was Taken ; les jauges ne remontent pas toutes seules, on les garde telles quelles)
var AtheriaSoifAttache = null
try { AtheriaSoifAttache = Java.loadClass('dev.ghen.thirst.foundation.common.capability.ModAttachment').PLAYER_THIRST.get() } catch (err) {
  console.warn('[Atheria zones sûres] soif introuvable : ' + err)
}
ServerEvents.tick(event => {
  if (event.server.tickCount % 4 != 2) return // fatigue remise à zéro 5 fois par seconde : moins de 4 points perdus entre deux (test de charge 6/12)
  event.server.players.forEach(p => {
    if (p.isSpectator() || p.isCreative()) return
    var zf = atheriaZoneSure(p.level, p.x, p.z)
    if (zf == null || zf.nom !== 'hameau') return // la faim et la soif ne sont figées qu'au hameau, pas à Longoni
    try { p.foodData.setExhaustion(0) } catch (err) {}
    if (AtheriaSoifAttache != null) try { p.getData(AtheriaSoifAttache).setExhaustion(0) } catch (err) {}
  })
})

// Chaque seconde, si un joueur est près du hameau : retrait sans butin des monstres entrés dans la zone
var AtheriaAABB = Java.loadClass('net.minecraft.world.phys.AABB')
ServerEvents.tick(event => {
  if (++SPAWN_SUR.compteur < 20) return
  SPAWN_SUR.compteur = 0
  var server = event.server, proche = false
  var level = server.overworld()
  ZONES_SURES.forEach(zs => zs.rects.forEach(r => {
    proche = false
    server.players.forEach(p => {
      if (('' + p.level.dimension) === 'minecraft:overworld' && p.x > r[0] - 96 && p.x < r[2] + 96 && p.z > r[1] - 96 && p.z < r[3] + 96) proche = true
    })
    if (!proche) return
    try {
      level.getEntities(null, new AtheriaAABB(r[0], level.getMinBuildHeight(), r[1], r[2] + 1, level.getMaxBuildHeight(), r[3] + 1)).forEach(e => {
        if ((zs.monstresSeulement ? !atheriaZoneRouverte(zs) && atheriaEstMonstre(e) && !atheriaLiveExempte(e, zs) : atheriaCreatureInterdite(e)) && e.isAlive()) e.discard()
      })
    } catch (err) {
      console.error('[Atheria zones sûres] ' + zs.nom + ' : ' + err)
    }
  }))
})
