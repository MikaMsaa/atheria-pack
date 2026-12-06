// Atheria Zombie Edition : le bruit attire les infectés et les zombies (tirs et explosions), pas les autres mobs hostiles.
// Un infecté sans cible marche vers la source du bruit. Un silencieux réduit fortement la portée.
var BRUIT_PORTEE_TIR = 48
var BRUIT_PORTEE_SILENCIEUX = 12
var BRUIT_PORTEE_EXPLOSION = 64
var BRUIT_HAUTEUR = 24
var BRUIT_MAX_MOBS = 40
var BRUIT_VITESSE = 1.15
var BRUIT_DELAI_TICKS = 20
var BRUIT_RELANCES = 4
var BRUIT_PAS_RELANCE = 50
var bruitDernier = {}

// Spore, les joueurs zombifiés de The Hordes et les zombies vanilla
var BRUIT_ZOMBIES = ['minecraft:zombie', 'minecraft:husk', 'minecraft:drowned', 'minecraft:zombie_villager']
function bruitEstInfecte(mob) {
  var id = '' + mob.type
  return id.indexOf('spore:') == 0 || id.indexOf('hordes:') == 0 || BRUIT_ZOMBIES.indexOf(id) >= 0
}

// La nuit, le bruit porte plus loin et les infectés sont plus nombreux à venir (Mika 6/12 : hordes attirées par le bruit,
// plus fortes la nuit) ; les soirs de horde (The Hordes, #horde du tableau atheria), encore plus.
var BRUIT_NUIT = { debut: 13000, fin: 23000, facteur: 1.5, horde: 1.75 }
function bruitFacteur(level) {
  var h = level.getDayTime() % 24000
  if (h < BRUIT_NUIT.debut || h > BRUIT_NUIT.fin) return 1
  try {
    var sb = level.getServer().getScoreboard(), obj = sb.getObjective('atheria')
    if (obj && sb.getOrCreatePlayerScore(Java.loadClass('net.minecraft.world.scores.ScoreHolder').forNameOnly('#horde'), obj).get() > 0) return BRUIT_NUIT.horde
  } catch (e) { }
  return BRUIT_NUIT.facteur
}

function bruitAttirer(level, x, y, z, portee, genre) {
  var facteur = bruitFacteur(level)
  portee = Math.round(portee * facteur)
  var maxMobs = Math.round(BRUIT_MAX_MOBS * Math.min(facteur, 1.5))
  var Mob = Java.loadClass('net.minecraft.world.entity.Mob')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var zone = new AABB(x - portee, y - BRUIT_HAUTEUR, z - portee, x + portee, y + BRUIT_HAUTEUR, z + portee)
  var attires = []
  var mobs = level['getEntitiesOfClass(java.lang.Class,net.minecraft.world.phys.AABB)'](Mob, zone)
  for (var i = 0; i < mobs.size() && attires.length < maxMobs; i++) {
    var mob = mobs.get(i)
    if (!bruitEstInfecte(mob)) continue
    if (mob.isNoAi() || mob.getTarget() != null) continue
    mob.getNavigation().moveTo(x, y, z, BRUIT_VITESSE)
    attires.push(mob)
  }
  // Les errances du mob reprennent vite le dessus : la marche est relancée quelques fois
  if (attires.length > 0) bruitRelancer(level, attires, x, y, z, BRUIT_RELANCES)
  if (attires.length > 0) bruitSignaler(level, x, y, z, portee, genre, attires.length)
  return attires.length
}

// Repère à l'écran (mod atheria_hud) : les joueurs qui entendent le bruit voient de quel côté les infectés vont converger
// Retiré (retours des testeurs du 25/11 : « retire la flèche qui détecte le danger, elle est buguée ») : plus rien
// n'est envoyé ; remettre BRUIT_FLECHE à true pour la rétablir.
var BRUIT_FLECHE = false
function bruitSignaler(level, x, y, z, portee, genre, n) {
  if (!BRUIT_FLECHE) return
  level.getPlayers().forEach(p => {
    var d = Math.hypot(p.getX() - x, p.getZ() - z)
    if (d < 4 || d > portee * 1.5 || Math.abs(p.getY() - y) > BRUIT_HAUTEUR * 2) return
    atheriaHud(p, { t: 'bruit', x: x, y: y, z: z, g: genre || 'tir', n: n })
  })
}

function bruitRelancer(level, mobs, x, y, z, reste) {
  level.getServer().scheduleInTicks(BRUIT_PAS_RELANCE, () => {
    mobs.forEach(mob => {
      if (mob.isAlive() && mob.getTarget() == null && mob.distanceToSqr(x, y, z) > 16) mob.getNavigation().moveTo(x, y, z, BRUIT_VITESSE)
    })
    if (reste > 1) bruitRelancer(level, mobs, x, y, z, reste - 1)
  })
}

NativeEvents.onEvent('com.tacz.guns.api.event.common.GunFireEvent', event => {
  try {
    var tireur = event.getShooter()
    if (tireur == null || tireur.level.isClientSide() || !tireur.isPlayer()) return
    var cle = '' + tireur.username
    var maintenant = tireur.level.getLevelData().getGameTime()
    if (bruitDernier[cle] != null && maintenant - bruitDernier[cle] < BRUIT_DELAI_TICKS) return
    bruitDernier[cle] = maintenant
    var silencieux = ('' + event.getGunItemStack().getComponentsPatch()).indexOf('silencer') >= 0
    bruitAttirer(tireur.level, tireur.getX(), tireur.getY(), tireur.getZ(), silencieux ? BRUIT_PORTEE_SILENCIEUX : BRUIT_PORTEE_TIR, 'tir')
  } catch (e) {
    console.error('[Atheria bruit] ' + e)
  }
})

NativeEvents.onEvent('net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', event => {
  try {
    var level = event.getLevel()
    if (level.isClientSide()) return
    var centre = event.getExplosion().center()
    bruitAttirer(level, centre.x(), centre.y(), centre.z(), BRUIT_PORTEE_EXPLOSION, 'explosion')
  } catch (e) {
    console.error('[Atheria bruit] ' + e)
  }
})

// Véhicules (Mika 6/12) : un moteur qui roule s'entend de loin. Toutes les 5 s, un joueur assis dans un véhicule MTS
// qui a parcouru au moins 12 blocs attire les infectés autour de lui (40 blocs, 60 la nuit). Les montures Zamani
// (jurassicreborn) ne font pas de bruit de moteur.
var BRUIT_VEHICULE = { periode: 100, distanceMin: 12, portee: 40 }
var bruitVehPos = {}
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % BRUIT_VEHICULE.periode != 37) return
  server.players.forEach(p => {
    var k = '' + p.username
    try {
      var v = p.isPassenger() ? p.getVehicle() : null
      if (!v || ('' + v.getType()).indexOf('jurassicreborn') >= 0 || ('' + v.getType()).indexOf('mts') < 0) { delete bruitVehPos[k]; return }
      var avant = bruitVehPos[k]
      bruitVehPos[k] = { x: p.getX(), z: p.getZ(), d: '' + p.level.dimension }
      if (!avant || avant.d != bruitVehPos[k].d) return
      if (Math.hypot(p.getX() - avant.x, p.getZ() - avant.z) < BRUIT_VEHICULE.distanceMin) return
      bruitAttirer(p.level, p.getX(), p.getY(), p.getZ(), BRUIT_VEHICULE.portee, 'vehicule')
    } catch (e) {
      console.error('[Atheria bruit] véhicule de ' + k + ' : ' + e)
    }
  })
})
PlayerEvents.loggedOut(event => { delete bruitVehPos['' + event.player.username] })
