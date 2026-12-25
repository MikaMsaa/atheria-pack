// Atheria - les échelles cassées des 2 bunkers du chapitre 3 (essai à pied du 25/12).
// Les bunkers du mod Underground Bunkers ont des puits à échelle dont les barreaux manquent là où le mur de derrière
// s'ouvre sur un étage (une échelle sans appui ne tient pas dans le jeu) : on y descend, on n'en remonte jamais.
// Constat au banc (recherche de chemin à pied, sans téléportation) :
//  - bunker du relais (lot 21) : l'entrée est un trou de 1 bloc de 22 blocs de haut (chute qui casse les jambes), le haut
//    de l'échelle est couvert de gravier, et les barreaux manquent entre chaque étage (46 -> 49, 54 -> 57) ;
//  - labo 7 : l'échelle d'entrée finit 3 blocs au-dessus du sol (85 -> 88), et une caméra de surveillance bouche
//    l'échelle qui mène au sous-sol du terminal (barreau 82).
// Les deux lieux sont protégés (ni casser ni poser) : un joueur qui y descendait restait enfermé jusqu'à sa mort.
// La carte est gelée : on ne pose pas de bloc. Aux endroits cassés, « accroupi en regardant en haut » attrape le barreau
// au-dessus, « accroupi en regardant en bas » le barreau au-dessous ; une note le dit quand on est au bon endroit. La chute
// dans les puits ne blesse pas. Si un jour les barreaux sont reposés, la recherche de bloc plus bas coupe l'aide toute seule.
var ECHELLES = {
  // [nom, sens, zone des pieds x1 y1 z1 x2 y2 z2, arrivée x y z, bloc qui doit manquer (null = toujours)]
  passages: [
    ['relais', 'haut', [-3706, 45.9, 1062.5, -3702, 47.6, 1066.5], [-3704.5, 49, 1064.5], [-3705, 48, 1064]],
    ['relais', 'haut', [-3707, 53.9, 1062, -3701, 55.6, 1067], [-3704.5, 57, 1064.5], [-3705, 56, 1064]],
    ['relais', 'haut', [-3705, 64.5, 1064, -3704, 67, 1065], [-3705.5, 68, 1064.5], [-3705, 68, 1064, 'gravel']],
    ['relais', 'bas', [-3707, 67.9, 1062, -3701, 69.6, 1067], [-3704.5, 66, 1064.5], [-3705, 68, 1064, 'gravel']],
    ['labo7', 'haut', [-1802, 84.9, -5097, -1799, 86.6, -5095], [-1800.5, 88, -5095.5], [-1801, 87, -5096]],
    ['labo7', 'haut', [-1827, 79, -5109, -1826, 82, -5108], [-1826.5, 83, -5108.5], [-1827, 82, -5109, 'surveillance_camera']],
    ['labo7', 'bas', [-1827, 82.5, -5109, -1826, 84.9, -5108], [-1826.5, 80, -5108.5], [-1827, 82, -5109, 'surveillance_camera']]
  ],
  // puits où une chute ne blesse pas : [x1 z1 x2 z2 ybas yhaut]
  puits: [[-3706, 1062, -3701, 1067, 45, 50], [-1828, -5111, -1823, -5106, 76.5, 79.5]],
  centres: [[-3704, 1064], [-1810, -5100]],
  note: {}, dernier: {}
}

function echellesCassee(level, b) {
  if (!b) return true
  var id = String(level.getBlock(b[0], b[1], b[2]).id)
  return b[3] ? id.indexOf(b[3]) >= 0 : id.indexOf('ladder') < 0
}

// tangage du regard (négatif = vers le haut), lu comme atheria_lunes_cinematique.js
function echellesRegard(p) {
  try { return Number(p.pitch) } catch (e) {}
  try { return Number(p.getViewXRot(1)) } catch (e) {}
  return 0
}

function echellesDans(p, z) {
  return p.x >= z[0] && p.x < z[3] && p.y >= z[1] && p.y < z[4] && p.z >= z[2] && p.z < z[5]
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 5 != 3 || server.players.isEmpty()) return
  var t = server.tickCount
  server.players.forEach(p => {
    if (p.level.dimension != 'minecraft:overworld' || p.isSpectator()) return
    if (!ECHELLES.centres.some(c => Math.abs(p.x - c[0]) < 40 && Math.abs(p.z - c[1]) < 40)) return
    var n = '' + p.username
    if (ECHELLES.dernier[n] && t - ECHELLES.dernier[n] < 30) return
    ECHELLES.passages.forEach(e => {
      if (!echellesDans(p, e[2]) || !echellesCassee(p.level, e[4])) return
      var regard = echellesRegard(p), voulu = e[1] == 'haut' ? regard < -35 : regard > 35
      if (p.isShiftKeyDown() && voulu) {
        ECHELLES.dernier[n] = t
        p.teleportTo(e[3][0], e[3][1], e[3][2])
        try { p.fallDistance = 0 } catch (e) {}
        server.runCommandSilent('playsound minecraft:block.ladder.step player ' + n + ' ' + e[3][0] + ' ' + e[3][1] + ' ' + e[3][2] + ' 1 1')
        return
      }
      var cle = n + e[2].join(',')
      if (ECHELLES.note[cle] && t - ECHELLES.note[cle] < 200) return
      ECHELLES.note[cle] = t
      atheriaHudAction(p, 'minecraft:ladder', e[1] == 'haut' ? 'Échelle hors de portée : regarde en haut et accroupis-toi pour l\'attraper.' : 'Pour descendre l\'échelle : regarde en bas et accroupis-toi.', '')
    })
  })
})

PlayerEvents.loggedOut(event => { var n = '' + event.player.username; delete ECHELLES.dernier[n] })

// une chute dans ces puits ne blesse pas (le trou d'entrée du relais fait 22 blocs)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var v = event.getEntity()
    if (!v.isPlayer() || v.level.isClientSide() || String(event.getSource().type().msgId()) != 'fall') return
    if (ECHELLES.puits.some(z => v.x >= z[0] && v.x < z[2] + 1 && v.z >= z[1] && v.z < z[3] + 1 && v.y >= z[4] && v.y < z[5])) event.setCanceled(true)
  } catch (e) {}
})
