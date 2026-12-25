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

// Mesuré au banc à 30 joueurs (25/12) : 20 à 30 tireurs côte à côte faisaient recalculer leur chemin aux mêmes infectés
// des dizaines de fois par seconde, relances comprises, et un infecté massé devant la porte ne trouve jamais de chemin
// vers un tireur perché : chaque recherche allait au bout pour rien. Le tiers du temps du serveur pendant l'attaque.
// Un infecté déjà en marche vers ce bruit garde son chemin, et il ne change pas de bruit plus d'une fois par seconde.
var bruitMarches = new (Java.loadClass('java.util.WeakHashMap'))()
var bruitMarcheErreur = false
function bruitMarcher(mob, x, y, z) {
  var nav = mob.getNavigation()
  try {
    var vise = nav.isInProgress() ? nav.getTargetPos() : null
    if (vise != null && Math.abs(vise.getX() + 0.5 - x) <= 2 && Math.abs(vise.getZ() + 0.5 - z) <= 2 && Math.abs(vise.getY() - y) <= 3) return
    var t = Number(mob.level.getLevelData().getGameTime()), avant = bruitMarches.get(mob)
    if (avant != null && t - Number(avant) >= 0 && t - Number(avant) < BRUIT_DELAI_TICKS) return
    bruitMarches.put(mob, t)
  } catch (e) {
    // en cas d'erreur le bruit marche comme avant ; elle est écrite une fois au journal
    if (!bruitMarcheErreur) { bruitMarcheErreur = true; console.error('[Atheria bruit] marche : ' + e) }
  }
  nav.moveTo(x, y, z, BRUIT_VITESSE)
}

// Deux tirs dans la même demi-seconde à moins de 8 blocs l'un de l'autre attirent les mêmes infectés au même endroit :
// le second ne refait pas le tour des créatures (ni ses relances). Chaque tireur garde son propre délai d'une seconde.
var BRUIT_PROCHE = { blocs: 8, hauteur: 4, ticks: 10 }
var bruitRecents = []
function bruitDejaEntendu(level, x, y, z, portee, t) {
  var dim = '' + level.dimension, garde = [], deja = false
  for (var i = 0; i < bruitRecents.length; i++) {
    var b = bruitRecents[i]
    if (t < b[3] || t - b[3] >= BRUIT_PROCHE.ticks) continue
    garde.push(b)
    if (b[5] == dim && b[4] >= portee && Math.abs(b[0] - x) <= BRUIT_PROCHE.blocs && Math.abs(b[2] - z) <= BRUIT_PROCHE.blocs && Math.abs(b[1] - y) <= BRUIT_PROCHE.hauteur) deja = true
  }
  if (!deja) garde.push([x, y, z, t, portee, dim])
  bruitRecents = garde
  return deja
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
    bruitMarcher(mob, x, y, z)
    attires.push(mob)
  }
  // Les errances du mob reprennent vite le dessus : la marche est relancée quelques fois. Pas pour un moteur : il rappelle
  // de lui-même toutes les 3 s, et relancer la marche vers un endroit qu'il a déjà quitté coûtait cher pour rien
  // (banc 23/12, rallye à 12 voitures : le tiers du temps du serveur passait dans ces relances)
  if (attires.length > 0 && genre != 'moteur') bruitRelancer(level, attires, x, y, z, BRUIT_RELANCES)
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
      if (mob.isAlive() && mob.getTarget() == null && mob.distanceToSqr(x, y, z) > 16) bruitMarcher(mob, x, y, z)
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
    var portee = silencieux ? BRUIT_PORTEE_SILENCIEUX : BRUIT_PORTEE_TIR
    if (bruitDejaEntendu(tireur.level, tireur.getX(), tireur.getY(), tireur.getZ(), portee, Number(maintenant))) return
    bruitAttirer(tireur.level, tireur.getX(), tireur.getY(), tireur.getZ(), portee, 'tir')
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

// Véhicules (Mika 6/12) : un moteur qui tourne s'entend de loin. Le bruit est émis par atheria_contenu_routes.js (toutes
// les 3 s, 40 blocs, moins avec Bricolage 3). Le second émetteur qui vivait ici (toutes les 5 s pour chaque joueur assis
// dans un véhicule en mouvement) le doublait, ignorait Bricolage 3 et comptait chaque passager : retiré le 23/12.
