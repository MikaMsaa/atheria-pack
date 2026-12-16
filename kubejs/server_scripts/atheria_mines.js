// Atheria - la mine vit : poches de gaz, filons riches et vieux casiers de mineur.
// Tout se joue au moment où un joueur casse un bloc : rien ne tourne quand personne ne mine.
// Poches de gaz (Mika 23/11 : bien plus fréquentes, le mineur doit rester sur ses gardes toute la session, et
// l'explosion tue sur le coup). Partout sous terre (sous le niveau 40, sans ciel), deux fois plus en profondeur.
var MINE_NIVEAU_GAZ = 40
// Audit qualité 4/12 (usure sur 30 jours, choix de Mika « Tout appliquer ») : un mineur casse des milliers de blocs,
// à 1 sur 90 il tombait sur plusieurs poches par session et mourait sans faute visible. Poches 3 fois moins
// fréquentes, un avertissement à l'ouverture, une seconde pour ranger sa flamme, et le cœur de l'explosion met à terre
// (très gravement blessé) au lieu de tuer net. Le gaz reste dangereux : s'y attarder sans masque tue toujours.
var MINE_CHANCE_GAZ = 1 / 270       // roche cassée entre les niveaux 40 et 0 (1 / 90 avant le 4/12)
var MINE_CHANCE_GAZ_PROFOND = 1 / 135 // sous le niveau 0 (1 / 45 avant le 4/12)
var MINE_CHANCE_FILON = 1 / 40
var MINE_CHANCE_CASIER = 1 / 600
var MINE_RAYON_MORTEL = 5           // dans ce rayon, l'explosion met à terre (MINE_DEGAT_COEUR)
var MINE_DEGAT_COEUR = 17           // presque toute la vie : on se relève, mais il faut se soigner tout de suite
var MINE_RAYON_SOUFFLE = 10         // au-delà, le souffle blesse encore
var MINE_REPIT_TICKS = 2400 // 2 minutes entre deux poches pour un même joueur
var MINE_FLAMME = /torch|lantern|campfire|flint_and_steel|fire_charge|lava_bucket|blaze/
var MINE_SANS_FLAMME = /flashlight|redstone/
var MINE_MASQUE = /mask|masque/
var MINE_ROCHE = /^minecraft:(stone|deepslate|tuff|andesite|diorite|granite|calcite|basalt|smooth_basalt|blackstone|dripstone_block)$/
// Blocs qui enflamment le gaz s'ils sont dans le nuage : torches et lanternes posées, feux, lave, fours allumés
// Toutes les flammes posées, y compris celles des mods (torches qui se consument de simple_burnout_torch, lanternes, etc.)
var MINE_BLOC_FLAMME = /(torch|lantern|campfire|fire)$|^minecraft:(lava|magma_block)$/
var MINE_BLOC_SANS_FLAMME = /redstone/
var mineRepit = {}

// Mika 16/12 (point 6) : les poches sont désormais FIXES dans la roche (tirées une fois pour toutes d'après la position,
// même fréquence qu'avant), pour que le détecteur de gaz puisse les sentir avant le coup de pioche.
function mineGazIci(x, y, z) {
  if (y >= MINE_NIVEAU_GAZ) return false
  var h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + 0.4187) * 43758.5453
  h = h - Math.floor(h)
  return h < (y < 0 ? MINE_CHANCE_GAZ_PROFOND : MINE_CHANCE_GAZ)
}

// Détecteur de gaz (atheria:detecteur_gaz, dans le sac) : sous terre, cherche chaque seconde une poche dans la roche à
// 6 blocs autour. Le rythme des bips dit la distance (1 bip/s à 5-6 blocs, 2 à 3-4, 4 à 1-2) : lisible sans lire.
var DETECTEUR = { rayon: 6, periode: 20 }
function mineDetecteurBips(joueur) {
  var px = Math.floor(joueur.x), py = Math.floor(joueur.y), pz = Math.floor(joueur.z), r = DETECTEUR.rayon, best = 99
  if (py - r >= MINE_NIVEAU_GAZ) return 0
  for (var dx = -r; dx <= r; dx++) for (var dy = -r; dy <= r; dy++) for (var dz = -r; dz <= r; dz++) {
    var d2 = dx * dx + dy * dy + dz * dz
    if (d2 > r * r || d2 >= best * best) continue
    if (!mineGazIci(px + dx, py + dy, pz + dz)) continue
    if (!MINE_ROCHE.test('' + joueur.level.getBlock(px + dx, py + dy, pz + dz).id)) continue
    best = Math.sqrt(d2)
  }
  if (best > r) return 0
  return best <= 2.5 ? 4 : best <= 4.5 ? 2 : 1
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % DETECTEUR.periode != 13) return
  server.players.forEach(p => {
    try {
      if (p.isSpectator() || p.y > MINE_NIVEAU_GAZ + DETECTEUR.rayon) return
      if (p.inventory.count('atheria:detecteur_gaz') <= 0) return
      if (p.level.canSeeSky(p.blockPosition())) return
      var n = mineDetecteurBips(p)
      for (var i = 0; i < n; i++) {
        var hauteur = n >= 4 ? 1.5 : n >= 2 ? 1.2 : 1.0
        server.scheduleInTicks(1 + i * Math.floor(DETECTEUR.periode / n), () => {
          server.runCommandSilent('execute as ' + p.username + ' at @s run playsound atheria:equipement.detecteur_bip player @s ~ ~ ~ 0.7 ' + hauteur)
        })
      }
      // la première fois qu'il s'affole, une icône le dit aussi
      if (n >= 4 && Number(server.tickCount) - (p.persistentData.getInt('atheria_detecteur_vu') | 0) > 1200) {
        p.persistentData.putInt('atheria_detecteur_vu', Number(server.tickCount))
        atheriaHudAction(p, 'atheria:detecteur_gaz', 'Poche de gaz tout près : ne casse pas par ici', 'rouge')
      }
    } catch (e) { }
  })
})

function mineTientFlamme(joueur) {
  var a = '' + joueur.getMainHandItem().getId()
  var b = '' + joueur.getOffhandItem().getId()
  return (MINE_FLAMME.test(a) && !MINE_SANS_FLAMME.test(a)) || (MINE_FLAMME.test(b) && !MINE_SANS_FLAMME.test(b))
}

function minePorteMasque(joueur) {
  // Le masque artisanal ne se porte pas : l'avoir sur soi suffit. Le sérum Zamani protège aussi (atheria_zamani.js).
  if (typeof atheriaAEffet == 'function' && atheriaAEffet(joueur, 'atheria:immunite_zamani')) return true
  return MINE_MASQUE.test('' + joueur.getHeadArmorItem().getId()) || joueur.inventory.count('atheria:masque_artisanal') > 0
}

// Une flamme posée dans le nuage ? (cube autour du centre, rayon actuel du nuage)
function mineBlocFlamme(niveau, x, y, z, r) {
  var cx = Math.floor(x), cy = Math.floor(y), cz = Math.floor(z)
  for (var dx = -r; dx <= r; dx++) for (var dy = -r; dy <= r; dy++) for (var dz = -r; dz <= r; dz++) {
    if (dx * dx + dy * dy + dz * dz > r * r) continue
    var b = niveau.getBlock(cx + dx, cy + dy, cz + dz)
    var id = '' + b.id
    if (!MINE_BLOC_FLAMME.test(id) || MINE_BLOC_SANS_FLAMME.test(id)) continue
    // Feu de camp éteint, torche consumée : sans danger
    var pr = null
    try { pr = b.properties } catch (e) { }
    if (pr) {
      if (('' + pr.get('lit')) == 'false') continue
      if (('' + pr.get('litstate')) == '0') continue
    }
    return true
  }
  return false
}

function mineExplosion(serveur, niveau, x, y, z) {
  // Le souffle ne creuse pas (bases et galeries intactes), mais il tue : personne ne survit au cœur de la poche.
  // Les dégâts passent d'abord, par commande : ils ne dépendent pas de l'explosion du jeu.
  var dim = niveau.dimension
  niveau.getPlayers().forEach(p => {
    var d2 = p.distanceToSqr(x, y, z)
    if (d2 > MINE_RAYON_SOUFFLE * MINE_RAYON_SOUFFLE || p.isCreative() || p.isSpectator()) return
    if (d2 <= MINE_RAYON_MORTEL * MINE_RAYON_MORTEL) {
      serveur.runCommandSilent('damage ' + p.username + ' ' + MINE_DEGAT_COEUR + ' minecraft:explosion')
      serveur.runCommandSilent('effect give ' + p.username + ' minecraft:darkness 10 0 true')
      serveur.runCommandSilent('effect give ' + p.username + ' minecraft:slowness 10 3 true')
      serveur.runCommandSilent('effect give ' + p.username + ' minecraft:nausea 10 0 true')
    } else {
      // Entre 5 et 10 blocs : blessé, sonné, mais vivant (de 14 à 6 points selon la distance)
      var deg = Math.round(14 - (Math.sqrt(d2) - MINE_RAYON_MORTEL) * 1.6)
      serveur.runCommandSilent('damage ' + p.username + ' ' + deg + ' minecraft:explosion')
      serveur.runCommandSilent('effect give ' + p.username + ' minecraft:darkness 6 0 true')
      serveur.runCommandSilent('effect give ' + p.username + ' minecraft:slowness 6 1 true')
    }
  })
  // Éclair, acouphène et secousse à l'écran, d'autant plus forts qu'on est près (mod atheria_hud)
  atheriaHudAutour(niveau, x, y, z, 24, { t: 'gaz_explosion', x: x, y: y, z: z })
  serveur.runCommandSilent('execute in ' + dim + ' run particle minecraft:explosion_emitter ' + x + ' ' + y + ' ' + z + ' 0 0 0 0 1 force')
  serveur.runCommandSilent('execute in ' + dim + ' run particle minecraft:flame ' + x + ' ' + y + ' ' + z + ' 3 2 3 0.15 200 force')
  serveur.runCommandSilent('execute in ' + dim + ' run playsound minecraft:entity.generic.explode block @a ' + x + ' ' + y + ' ' + z + ' 4 0.6')
  // Recul et dégâts aux mobs : explosion du jeu, sans casser de bloc
  try {
    niveau['explode(net.minecraft.world.entity.Entity,double,double,double,float,net.minecraft.world.level.Level$ExplosionInteraction)'](null, x, y, z, 4.0, Java.loadClass('net.minecraft.world.level.Level$ExplosionInteraction').NONE)
  } catch (e) {
    console.warn('[Atheria] poche de gaz : explosion du jeu impossible (' + e + '), dégâts déjà appliqués')
  }
}

// Le gaz se répand dans la grotte (Mika 27/11 : « que le gaz après que la poche a été percée se répande dans la grotte
// du joueur sur une certaine zone et pas seulement quelques blocs »). Il remplit les galeries reliées à la poche, couche
// par couche, sans traverser la roche ni l'eau, jusqu'à MINE_GAZ_VOLUME blocs d'air ou MINE_GAZ_PORTEE blocs de la poche.
// Toujours sans avertissement. Dans le gaz, sans masque : nausée, fatigue et une petite blessure par seconde (le gaz
// peut tuer celui qui s'attarde, l'écran de mort le dit) ; une flamme n'importe où dans le nuage le fait exploser là.
var MINE_GAZ_VOLUME = 900           // blocs d'air au plus (performances)
var MINE_GAZ_PORTEE = 24            // distance maximale à la poche
var MINE_GAZ_COUCHES = 2            // couches gagnées par seconde
var MINE_GAZ_DUREE = 45             // secondes avant que le gaz se dissipe
var MINE_GAZ_DEGAT = 1              // points de vie par seconde dans le gaz, sans masque
var MineBlockPos = Java.loadClass('net.minecraft.core.BlockPos')

function mineGazPasse(niveau, x, y, z) {
  var st = niveau.getBlockState(new MineBlockPos(x, y, z))
  if (st.isAir()) return true
  if (!st.getFluidState().isEmpty()) return false
  return !st.blocksMotion()
}

function minePocheGaz(joueur, x, y, z) {
  var serveur = joueur.server
  var niveau = joueur.level
  var dim = niveau.dimension
  var ox = Math.floor(x), oy = Math.floor(y), oz = Math.floor(z)
  var cle = (a, b, c) => a + ',' + b + ',' + c
  var nuage = {}, cellules = [], front = [[ox, oy, oz]]
  nuage[cle(ox, oy, oz)] = true
  cellules.push([ox, oy, oz])
  var touches = {}
  serveur.runCommandSilent('execute in ' + dim + ' run playsound minecraft:block.lava.extinguish block @a ' + x + ' ' + y + ' ' + z + ' 1.2 0.5')
  // avertissement (audit 4/12) : le sifflement se voit et se lit, à temps pour reculer ou ranger sa flamme
  serveur.runCommandSilent('execute in ' + dim + ' run particle minecraft:campfire_cosy_smoke ' + x + ' ' + y + ' ' + z + ' 0.3 0.3 0.3 0.02 12 force')
  niveau.getPlayers().forEach(p => {
    if (p.distanceToSqr(x, y, z) > 16 * 16) return
    atheriaHudAction(p, 'tacz_tactical_breaching:gas_mask', mineTientFlamme(p) ? 'Ça siffle… du gaz ! Range ta flamme, vite.' : 'Ça siffle… du gaz ! Recule.', 'rouge')
  })
  var averti = {}
  var restant = MINE_GAZ_DUREE
  var DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  var tour = () => {
    // le nuage gagne quelques couches de galerie
    for (var c = 0; c < MINE_GAZ_COUCHES && front.length && cellules.length < MINE_GAZ_VOLUME; c++) {
      var suivant = []
      front.forEach(p => DIRS.forEach(d => {
        if (cellules.length >= MINE_GAZ_VOLUME) return
        var nx = p[0] + d[0], ny = p[1] + d[1], nz = p[2] + d[2], k = cle(nx, ny, nz)
        if (nuage[k]) return
        if (Math.abs(nx - ox) > MINE_GAZ_PORTEE || Math.abs(ny - oy) > MINE_GAZ_PORTEE || Math.abs(nz - oz) > MINE_GAZ_PORTEE) return
        if (!mineGazPasse(niveau, nx, ny, nz)) return
        nuage[k] = true
        cellules.push([nx, ny, nz])
        suivant.push([nx, ny, nz])
      }))
      front = suivant
    }
    // nuage visible : fumée lourde et voile jaune-vert sur une partie des blocs
    var n = Math.min(cellules.length, 40)
    for (var i = 0; i < n; i++) {
      var q = cellules[Math.floor(Math.random() * cellules.length)]
      serveur.runCommandSilent('execute in ' + dim + ' run particle minecraft:campfire_cosy_smoke ' + (q[0] + 0.5) + ' ' + (q[1] + 0.4) + ' ' + (q[2] + 0.5) + ' 0.4 0.25 0.4 0.003 2 force')
      if (i % 2 == 0) serveur.runCommandSilent('execute in ' + dim + ' run particle minecraft:entity_effect{color:[0.62,0.68,0.25,0.75]} ' + (q[0] + 0.5) + ' ' + (q[1] + 0.5) + ' ' + (q[2] + 0.5) + ' 0.45 0.35 0.45 0 3 force')
    }
    if (restant % 3 == 0) serveur.runCommandSilent('execute in ' + dim + ' run playsound minecraft:block.fire.extinguish block @a ' + x + ' ' + y + ' ' + z + ' 0.5 0.4')
    // une flamme posée dans le nuage ?
    var feu = null
    for (var j = 0; j < cellules.length && !feu; j++) {
      var cc = cellules[j]
      if (mineBlocFlamme(niveau, cc[0] + 0.5, cc[1] + 0.5, cc[2] + 0.5, 0)) feu = cc
    }
    if (feu) {
      mineExplosion(serveur, niveau, feu[0] + 0.5, feu[1] + 0.5, feu[2] + 0.5)
      return
    }
    var boum = null
    niveau.getPlayers().forEach(p => {
      if (boum || p.isSpectator() || p.isCreative()) return
      var px = Math.floor(p.x), pz = Math.floor(p.z), py = Math.floor(p.y)
      if (!nuage[cle(px, py, pz)] && !nuage[cle(px, py + 1, pz)]) { delete touches[p.username]; return }
      // une seconde de grâce pour ranger sa flamme avant que le gaz prenne feu
      if (mineTientFlamme(p)) {
        if (averti[p.username]) { boum = [p.x, p.y + 1, p.z]; return }
        averti[p.username] = true
        atheriaHudAction(p, 'minecraft:torch', 'Ta flamme ! Le gaz va s\'enflammer.', 'rouge')
      } else delete averti[p.username]
      if (!touches[p.username]) {
        touches[p.username] = true
        atheriaHud(p, { t: 'gaz', x: p.x, y: p.y + 1, z: p.z, duree: restant * 20 + 20 })
      }
      if (minePorteMasque(p)) return
      serveur.runCommandSilent('effect give ' + p.username + ' minecraft:nausea 6 0 true')
      serveur.runCommandSilent('effect give ' + p.username + ' minecraft:mining_fatigue 4 1 true')
      serveur.runCommandSilent('damage ' + p.username + ' ' + MINE_GAZ_DEGAT + ' atheria:gaz')
    })
    if (boum) {
      mineExplosion(serveur, niveau, boum[0], boum[1], boum[2])
      return
    }
    restant--
    if (restant > 0) serveur.scheduleInTicks(20, tour)
  }
  serveur.scheduleInTicks(30, tour)
}

// Essai sur une copie : /atheria_gaz ouvre une poche à 2 blocs devant soi (opérateurs seulement)
ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('atheria_gaz').requires(s => s.hasPermission(2)).executes(ctx => {
    var p = ctx.source.player
    if (!p) return 0
    var v = p.getLookAngle()
    minePocheGaz(p, Math.floor(p.x + v.x() * 2) + 0.5, Math.floor(p.y + 1) + 0.5, Math.floor(p.z + v.z() * 2) + 0.5)
    return 1
  }))
})

BlockEvents.broken(event => {
  var joueur = event.player
  if (joueur == null || joueur.isCreative()) return
  var bloc = event.block
  var id = '' + bloc.id
  var y = bloc.y
  if (y > 40 || joueur.level.canSeeSky(bloc.pos)) return
  var hasard = Math.random()
  if (/_ore$/.test(id)) {
    if (hasard < MINE_CHANCE_FILON) {
      var taille = 2 + Math.floor(Math.random() * 3)
      for (var i = 0; i < taille; i++) bloc.popItem(bloc.getDrops(joueur, joueur.getMainHandItem()).get(0))
      joueur.level.server.runCommandSilent('xp add ' + joueur.username + ' ' + (4 + taille * 2))
      atheriaHudAction(joueur, 'minecraft:iron_pickaxe', 'Filon riche !', 'vert')
    }
    return
  }
  if (!MINE_ROCHE.test(id)) return
  if (hasard < MINE_CHANCE_CASIER) {
    var x = bloc.x, z = bloc.z
    event.server.scheduleInTicks(1, () => {
      event.server.runCommandSilent('execute in ' + joueur.level.dimension + ' run setblock ' + x + ' ' + y + ' ' + z + ' minecraft:barrel[facing=up]{LootTable:"minecraft:chests/abandoned_mineshaft"}')
    })
    atheriaHudAction(joueur, 'minecraft:barrel', 'Ta pioche heurte du métal : un vieux casier de mineur.', 'ambre')
    return
  }
  if (y < MINE_NIVEAU_GAZ && mineGazIci(bloc.x, y, bloc.z)) {
    var temps = Number(joueur.level.getLevelData().getGameTime())
    if (mineRepit[joueur.username] && temps < mineRepit[joueur.username]) return
    mineRepit[joueur.username] = temps + MINE_REPIT_TICKS
    minePocheGaz(joueur, bloc.x + 0.5, y + 0.5, bloc.z + 0.5)
  }
})
