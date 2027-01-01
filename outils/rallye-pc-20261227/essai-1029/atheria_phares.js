// Atheria - phares de véhicules qui éclairent vraiment la route (retours bêta du 25/11, lot 2).
// Les phares MTS ne sont qu'un faisceau dessiné : ils n'éclairent pas le monde. Ici, tant que les phares d'un véhicule
// sont allumés (variable MTS « headlight »), les joueurs du voisinage reçoivent des blocs de lumière
// invisibles (minecraft:light) devant lui, seulement dans les cases vides.
// Ces blocs n'existent que dans le jeu des joueurs : le serveur envoie des paquets de bloc et ne touche jamais au monde.
// Rien n'est donc écrit sur la carte, et un arrêt brutal du serveur ne peut laisser aucune lumière derrière lui.
// (Avant le 25/12 les blocs étaient posés pour de vrai et notés dans les données du serveur ; ces données arrivent sur le
// disque bien après les blocs, et un serveur coupé net laissait les lumières sur la carte.)
var PHARES = {
  periode: 4,                          // mise à jour tous les 4 ticks (5 fois par seconde)
  rappel: 10,                          // tous les 10 passages (2 secondes), un véhicule renvoie ses lumières
  jour: 12,                            // lumière du ciel à partir de laquelle un phare ne se voit plus (Phares.java : même règle)
  points: [[3, 15], [6, 15], [10, 14], [14, 12], [18, 10]], // [distance devant le véhicule, niveau de lumière]
  cle: 'atheria_phares_poses',         // liste des blocs posés pour de vrai par les versions d'avant le 25/12
  ancien: false,
  tics: 0,
  fixes: [],                           // par véhicule de la liste : [x, y, z, ses lumières] à son dernier calcul
  // "x y z" -> [niveau, position, x, y, z] : les lumières montrées en ce moment. Rangé dans global.atheriaRelais (créé
  // au démarrage, il survit à /reload) : sans cela un rechargement oublierait les lumières montrées, qui resteraient
  // chez les joueurs.
  vus: (global.atheriaRelais && global.atheriaRelais.pharesVus) || {}
}
if (global.atheriaRelais) global.atheriaRelais.pharesVus = PHARES.vus

function atheriaPharesClasses(server) {
  if (PHARES.c) return PHARES.c
  var Blocs = Java.loadClass('net.minecraft.world.level.block.Blocks')
  var level = server.overworld()
  var c = {
    Phys: Java.loadClass('minecrafttransportsimulator.entities.instances.EntityVehicleF_Physics'),
    P3: Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D'),
    Troncon: Java.loadClass('net.minecraft.world.level.ChunkPos'),
    Paquet: Java.loadClass('net.minecraft.network.protocol.game.ClientboundBlockUpdatePacket'),
    ciel: Java.loadClass('net.minecraft.world.level.LightLayer').SKY,
    Lot: Java.loadClass('net.minecraft.network.protocol.game.ClientboundBundlePacket'),
    Liste: Java.loadClass('java.util.ArrayList'),
    // Objets du serveur qui ne changent pas tant qu'il tourne. Chaque appel au jeu coûte ici quelques microsecondes :
    // ils sont demandés une fois, pas 5 fois par seconde.
    niveau: level,
    vehicules: Java.loadClass('mcinterface1211.WrapperWorld').getWrapperFor(level),
    carte: level.getChunkSource().chunkMap,
    joueurs: server.getPlayerList(),
    monde: Java.loadClass('net.minecraft.world.level.Level').OVERWORLD,
    air: Blocs.AIR.defaultBlockState(),
    etats: {}                          // niveau de lumière -> état du bloc minecraft:light
  }
  Blocs.LIGHT.getStateDefinition().getPossibleStates().forEach(e => {
    var m = /level=(\d+),waterlogged=false/.exec('' + e)
    if (m) c.etats[m[1]] = e
  })
  return PHARES.c = c
}

// Retire les blocs de lumière que les versions d'avant le 25/12 avaient posés pour de vrai et notés (une seule fois).
function atheriaPharesAncien(server, level) {
  var s = server.persistentData.getString(PHARES.cle)
  if (!s) return
  s.split(';').forEach(k => {
    var t = k.split(' ')
    if (t.length != 3) return
    var b = level.getBlock(parseInt(t[0]), parseInt(t[1]), parseInt(t[2]))
    if (b.id == 'minecraft:light') b.set('minecraft:air')
  })
  server.persistentData.remove(PHARES.cle)
}

ServerEvents.tick(event => {
  if (++PHARES.tics % PHARES.periode != 0) return
  var server = event.server
  var c = atheriaPharesClasses(server), level = c.niveau
  if (!PHARES.ancien) { PHARES.ancien = true; atheriaPharesAncien(server, level) }
  var tour = PHARES.tics / PHARES.periode
  var voulus = {}                      // "x y z" -> niveau de lumière
  var lots = []                        // un par véhicule allumé : [x, y, z, paquets du passage, ses lumières, rappel]
  var fixes = []
  var dys = [0, 1, -1, 2]
  var liste = c.vehicules.getEntitiesExtendingType(c.Phys)
  for (var i = 0, n = liste.size(); i < n; i++) {
    var v = liste.get(i)
    var phare = v.getOrCreateVariable('headlight')
    if (!phare || !phare.isActive) continue
    var p = v.position, px = p.x, py = p.y, pz = p.z
    // De jour, dehors, ces lumières ne se voient pas, mais chacune fait recalculer au jeu du joueur la lumière, le terrain et
    // l'herbe : 300 par seconde dans la course à 12 (27/12). Tunnels, grottes et nuit les gardent.
    if (level.getBrightness(c.ciel, new BlockPos(Math.floor(px), Math.floor(py + 1.5), Math.floor(pz))) - level.getSkyDarken() >= PHARES.jour) continue
    // Le jeu d'un joueur calcule lui-même la lumière de ce qu'il a reçu, mais il applique en retard celle des tronçons
    // qu'il vient de recevoir, et elle écrase alors la nôtre. Plutôt que de suivre qui a reçu quoi (coûteux dès que
    // beaucoup de joueurs voient beaucoup de voitures), chaque véhicule renvoie ses lumières à tout son voisinage
    // toutes les 2 s, chacun à son tour : un arrivant, un joueur qui réapparaît ou une lumière écrasée sont servis au
    // rappel suivant. Sur une lumière intacte le rappel ne change rien chez le joueur.
    var rappel = (tour + i) % PHARES.rappel == 0
    var f = PHARES.fixes[i]
    // entre deux rappels, un véhicule qui n'a pas bougé d'un bloc garde ses lumières : rien n'est relu
    if (rappel || !f || (f[0] - px) * (f[0] - px) + (f[1] - py) * (f[1] - py) + (f[2] - pz) * (f[2] - pz) >= 1) {
      // personne n'a ce véhicule à l'écran : rien à montrer, rien à lire
      if (c.carte.getPlayers(new c.Troncon(Math.floor(px) >> 4, Math.floor(pz) >> 4), false).isEmpty()) continue
      var a = new c.P3(0, 0, 1).rotate(v.orientation), ax = a.x, ay = a.y, az = a.z
      f = [px, py, pz, []]
      for (var j = 0; j < PHARES.points.length; j++) {
        var d = PHARES.points[j][0]
        var x = Math.floor(px + ax * d)
        var z = Math.floor(pz + az * d)
        var y0 = Math.floor(py + ay * d) + 1
        // cherche une case d'air à hauteur de phare, sinon juste au-dessus ou en dessous (pentes)
        for (var k = 0; k < dys.length; k++) {
          var y = y0 + dys[k], pos = new BlockPos(x, y, z)
          if (level.isEmptyBlock(pos)) { f[3].push([x + ' ' + y + ' ' + z, PHARES.points[j][1], pos, x, y, z]); break }
        }
      }
    }
    fixes[i] = f
    var lot = [px, py, pz, null, [], rappel]
    lots.push(lot)
    f[3].forEach(l => {
      if (!voulus[l[0]]) lot[4].push(l)
      voulus[l[0]] = Math.max(voulus[l[0]] || 0, l[1])
    })
  }
  PHARES.fixes = fixes
  var ajouter = (lot, paquet) => (lot[3] || (lot[3] = new c.Liste())).add(paquet)
  lots.forEach(lot => lot[4].forEach(l => {
    var cle = l[0], niveau = voulus[cle], vu = PHARES.vus[cle]
    if (vu && vu[0] === niveau && !lot[5]) return
    // déjà montrée : l'air part d'abord, c'est le changement d'état qui fait recalculer la lumière au jeu du joueur
    // (la case est vide dans le monde, on vient de le lire)
    if (vu) ajouter(lot, new c.Paquet(l[2], c.air))
    ajouter(lot, new c.Paquet(l[2], c.etats[niveau]))
    PHARES.vus[cle] = [niveau, l[2], l[3], l[4], l[5]]
  }))
  Object.keys(PHARES.vus).forEach(cle => {
    if (voulus[cle]) return
    var vu = PHARES.vus[cle]
    delete PHARES.vus[cle]
    // Lumière qui n'est plus devant un véhicule : le vrai bloc du monde est renvoyé. Avec le véhicule allumé tout
    // proche, donc dans le même lot que les lumières qui la remplacent ; sinon (phares éteints, véhicule parti ou
    // déplacé d'un coup) autour de l'endroit lui-même.
    var lot = lots.find(l => Math.abs(l[0] - vu[2]) < 48 && Math.abs(l[2] - vu[4]) < 48)
    if (!lot) lots.push(lot = [vu[2], vu[3], vu[4], null])
    ajouter(lot, new c.Paquet(vu[1], level.getBlockState(vu[1])))
  })
  // Un lot par véhicule, à tous les joueurs assez près pour avoir l'endroit à l'écran (la marge couvre le coin de la
  // zone vue et la hauteur) ; le jeu d'un joueur qui n'a pas reçu le tronçon ignore le paquet. Le jeu applique un lot
  // entier dans la même image : la lumière ne clignote jamais.
  var portee = 0
  lots.forEach(l => {
    if (!l[3]) return
    portee = portee || (c.joueurs.getViewDistance() + 2) * 23 + 160
    c.joueurs.broadcast(null, l[0], l[1], l[2], portee, c.monde, new c.Lot(l[3]))
  })
})
