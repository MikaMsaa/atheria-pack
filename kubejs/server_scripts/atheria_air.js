// Atheria : l'air de la zone contaminée et des zones rouges (palier 5). Sans masque et filtre, il empoisonne.
// Les infectés y sont aussi plus nombreux.
var AIR = {
  biome: 'atheria:zone_contaminee',
  periode: 40,
  graceSec: 8,
  filtreSec: 480,          // un filtre sur un vrai masque (Mika 16/12 : 240 -> 480, une vraie sortie de 8 min)
  filtreArtisanalSec: 180, // sur le masque artisanal (90 -> 180, toujours moins bien que le vrai masque)
  souffleQuart: 0.25,      // sous 25 % de filtre : souffle lourd dans le masque toutes les 4 s, toutes les 2 s sous 10 %
  infectesPeriode: 400,
  infectesMax: 10,
  infectesRayon: 48
}
var AIR_INFECTES = ['spore:inf_human', 'spore:inf_human', 'spore:inf_human', 'spore:inf_wanderer', 'spore:inf_wanderer', 'spore:inf_villager', 'spore:inf_husk', 'spore:knight']
var AIR_MASQUE = /mask|masque|respirator/
var airTick = { n: 0 }

function airBiome(joueur) {
  var BP = Java.loadClass('net.minecraft.core.BlockPos')
  var cle = joueur.level.getBiome(new BP(Math.floor(joueur.x), Math.floor(joueur.y), Math.floor(joueur.z))).unwrapKey()
  return cle.isPresent() && ('' + cle.get().location()) == AIR.biome
}

function airRespirer(joueur) {
  var data = joueur.persistentData
  // sérum Zamani (atheria_zamani.js) : l'air ne fait rien, le filtre ne s'use pas
  if (typeof atheriaAEffet == 'function' && atheriaAEffet(joueur, 'atheria:immunite_zamani')) { data.putInt('atheria_air_expo', 0); atheriaHud(joueur, { t: 'air', f: 1, e: 1, m: true }); return }
  var surTete = AIR_MASQUE.test('' + joueur.getHeadArmorItem().getId())
  // décoction du Foundi (atheria_quetes_preuves.js) : 45 s où l'air ne fait rien, le filtre ne s'use pas ; sert à l'épreuve du souffle
  if (typeof atheriaDecoctionActive == 'function' && atheriaDecoctionActive(joueur)) {
    data.putInt('atheria_air_expo', 0)
    atheriaHud(joueur, { t: 'air', f: 1, e: 1, m: true })
    if (typeof atheriaEpreuveSouffle == 'function') atheriaEpreuveSouffle(joueur, AIR.periode / 20, surTete)
    return
  }
  var artisanal = !surTete && joueur.inventory.count('atheria:masque_artisanal') > 0
  if (surTete || artisanal) {
    var reste = data.getInt('atheria_filtre_reste')
    if (reste <= 0 && joueur.inventory.count('atheria:filtre') > 0) {
      joueur.server.runCommandSilent('clear ' + joueur.username + ' atheria:filtre 1')
      reste = (artisanal ? AIR.filtreArtisanalSec : AIR.filtreSec) * (joueur.tags.contains('skill_medecine_1') ? 1.5 : 1)
      atheriaHudAction(joueur, 'atheria:filtre', 'Tu visses un filtre neuf sur ton masque.', 'vert')
    }
    if (reste > 0) {
      var max = (artisanal ? AIR.filtreArtisanalSec : AIR.filtreSec) * (joueur.tags.contains('skill_medecine_1') ? 1.5 : 1)
      data.putInt('atheria_filtre_reste', reste - AIR.periode / 20)
      data.putInt('atheria_air_expo', 0)
      var frac = Math.max(0, Math.min(1, (reste - AIR.periode / 20) / max))
      atheriaHud(joueur, { t: 'air', f: frac, e: 1, m: true })
      // filtre qui faiblit : on l'entend avant de le voir (souffle lourd, rien ne cache l'écran)
      if (frac > 0 && frac <= AIR.souffleQuart && (frac <= 0.1 || Math.floor(airTick.n / AIR.periode) % 2 == 0))
        joueur.server.runCommandSilent('execute as ' + joueur.username + ' at @s run playsound atheria:equipement.souffle_masque player @s ~ ~ ~ ' + (frac <= 0.1 ? '0.9' : '0.6') + ' 1')
      if (frac > 0 && frac <= AIR.souffleQuart && !data.getBoolean('atheria_filtre_faible')) {
        data.putBoolean('atheria_filtre_faible', true)
        atheriaHudAction(joueur, 'atheria:filtre', joueur.inventory.count('atheria:filtre') > 0 ? 'Filtre presque saturé : le suivant est dans ton sac' : 'Filtre presque saturé et plus de rechange : sors de la zone', joueur.inventory.count('atheria:filtre') > 0 ? 'ambre' : 'rouge', frac)
      }
      if (frac > AIR.souffleQuart) data.remove('atheria_filtre_faible')
      if (reste - AIR.periode / 20 <= 0) atheriaHudAction(joueur, 'atheria:filtre', 'Ton filtre est saturé.', 'ambre')
      return
    }
  }
  var expo = data.getInt('atheria_air_expo') + AIR.periode / 20
  data.putInt('atheria_air_expo', expo)
  var grace = AIR.graceSec * (joueur.tags.contains('skill_medecine_2') ? 3 : 1)
  // jauge à l'écran (mod atheria_hud) : le souffle qu'il reste avant le poison
  atheriaHud(joueur, { t: 'air', f: -1, e: Math.max(0, (grace - expo) / grace), m: surTete || artisanal })
  if (expo < grace) {
    // la jauge montre la suite : le message une seule fois en entrant
    if (expo <= AIR.periode / 20) atheriaHudAction(joueur, 'tacz_tactical_breaching:gas_mask', surTete || artisanal ? 'Ton masque n\'a plus de filtre. L\'air pique déjà.' : 'L\'air te brûle la gorge. Il te faut un masque et un filtre.', 'rouge')
    return
  }
  joueur.potionEffects.add('minecraft:poison', 80, 0, false, false)
}

// Retours des testeurs du 25/11 : masque porté + filtre (en place ou dans l'inventaire) = brume de la zone contaminée
// et voile de la tempête de cendres réduits d'environ 60 %. L'état est envoyé au client seulement quand il change.
function airFiltreVisuel(joueur) {
  var d = joueur.persistentData
  var masque = AIR_MASQUE.test('' + joueur.getHeadArmorItem().getId()) || joueur.inventory.count('atheria:masque_artisanal') > 0
  var protege = masque && (d.getInt('atheria_filtre_reste') > 0 || joueur.inventory.count('atheria:filtre') > 0)
  if (d.contains('atheria_filtre_visuel') && d.getBoolean('atheria_filtre_visuel') == protege) return
  d.putBoolean('atheria_filtre_visuel', protege)
  atheriaHud(joueur, { t: 'filtre', p: protege })
  joueur.sendData('atheria_filtre', { p: protege })
}

function airInfectes(joueur) {
  var level = joueur.level
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var r = AIR.infectesRayon
  var mobs = level['getEntitiesOfClass(java.lang.Class,net.minecraft.world.phys.AABB)'](Mob, new AABB(joueur.x - r, joueur.y - 24, joueur.z - r, joueur.x + r, joueur.y + 24, joueur.z + r))
  var n = 0
  for (var i = 0; i < mobs.size(); i++) if (('' + mobs.get(i).type).indexOf('spore:') == 0) n++
  if (n >= AIR.infectesMax) return
  var angle = Math.random() * 2 * Math.PI, d = 24 + Math.random() * 14
  var x = Math.floor(joueur.x + Math.cos(angle) * d), z = Math.floor(joueur.z + Math.sin(angle) * d)
  if (!level.hasChunk(x >> 4, z >> 4)) return
  var HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  var y = level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z)
  if (Math.abs(y - joueur.y) > 20) return
  var mob = level.createEntity(AIR_INFECTES[Math.floor(Math.random() * AIR_INFECTES.length)])
  if (mob == null) return
  mob.setPosition(x + 0.5, y, z + 0.5)
  mob.spawn()
}

ServerEvents.tick(event => {
  airTick.n++
  if (airTick.n % AIR.periode != 0) return
  var serveur = event.server
  var infectes = airTick.n % AIR.infectesPeriode == 0
  serveur.players.forEach(joueur => {
    if (joueur.isCreative() || joueur.isSpectator() || !joueur.isAlive()) return
    airFiltreVisuel(joueur)
    // zone contaminée, ou zone rouge (palier 5 de la grille des paliers, atheria_zones_rouges.js)
    // ... ou le Nid des veilleurs (atheria_chapitre4.js) : air toxique, mais pas d'infectés en plus à 30 blocs du camp des Enfants
    var nid = typeof atheriaNidAir === 'function' && atheriaNidAir(joueur)
    // la nuit du CHM (atheria_live_chm.js) : l'air de Mamoudzou ne compte pas sur le terrain de la nuit
    if (joueur.level.dimension != 'minecraft:overworld' || (typeof atheriaChmAirLibre === 'function' && atheriaChmAirLibre(joueur)) || !(nid || airBiome(joueur) || (typeof atheriaZoneRougeAir === 'function' && atheriaZoneRougeAir(joueur)))) {
      // sortie de la zone : la jauge s'efface
      if (joueur.persistentData.getBoolean('atheria_air_dans')) {
        joueur.persistentData.putBoolean('atheria_air_dans', false)
        atheriaHud(joueur, { t: 'air', fin: true })
      }
      // 25/12 : à l'air libre, le souffle revient au rythme où il part (8 s dehors pour 8 s de souffle). Le compteur
      // n'était jamais remis à zéro : les 8 s de répit et le message d'entrée ne servaient qu'une fois par joueur, et à
      // chaque zone ou tempête suivante le poison tombait dès la première vérification, sans un mot. Pas de retour à
      // zéro d'un coup : entrer et sortir à la limite ne donne pas un souffle sans fin. Pendant qu'une tempête le fait
      // respirer dehors (atheria_tempetes.js), rien ne revient.
      var souffle = joueur.persistentData.getInt('atheria_air_expo')
      // (la note de tempête d'un joueur déconnecté en pleine tempête reste posée : elle ne compte que si une tempête souffle)
      if (souffle > 0 && !(joueur.persistentData.getBoolean('atheria_air_tempete') && serveur.persistentData.getLong('atheria_tempete_fin') > 0)) joueur.persistentData.putInt('atheria_air_expo', Math.max(0, souffle - AIR.periode / 20))
      return
    }
    joueur.persistentData.putBoolean('atheria_air_dans', true)
    airRespirer(joueur)
    if (infectes && !nid && ('' + joueur.level.getDifficulty()).toLowerCase() != 'peaceful' && joueur.level.getGameRules().getBoolean(Java.loadClass('net.minecraft.world.level.GameRules').RULE_DOMOBSPAWNING)) airInfectes(joueur)
  })
})

// à la connexion, le client ne sait rien : on renverra l'état du filtre
PlayerEvents.loggedIn(event => { event.player.persistentData.remove('atheria_filtre_visuel') })
