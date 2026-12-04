// Atheria - pas de monstres sous les auvents des stations-service (Mika 29/11 puis 30/11 : « il y a toujours des
// monstres en dessous »). La lumière ne suffit pas : le directeur du bestiaire n'en tient compte que le jour, la nuit
// et pendant les tempêtes il fait apparaître ses infectés partout. Dans un rayon de 20 blocs autour du centre de chaque
// station (POMPES.stations, atheria_pompes.js), au-dessus de y 50 : aucun monstre n'apparaît (directeur, naturel,
// hordes), et ceux enregistrés là dans la carte ne reviennent pas au chargement. Un monstre qui y entre en poursuivant
// un joueur reste : ce n'est pas une zone sûre, on peut s'y battre. Les monstres des soirées live passent.
var STATIONS_SURES = { rayon: 20, yMin: 50 }

function atheriaStationSure(x, y, z) {
  if (y < STATIONS_SURES.yMin) return false
  var r2 = STATIONS_SURES.rayon * STATIONS_SURES.rayon, l = POMPES.stations
  for (var i = 0; i < l.length; i++) {
    var dx = x - l[i][1], dz = z - l[i][2]
    if (dx * dx + dz * dz <= r2) return true
  }
  return false
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
  var level = event.getLevel()
  if (level.isClientSide() || ('' + level.dimension) !== 'minecraft:overworld') return
  var e = event.getEntity()
  if (!atheriaEstMonstre(e) || atheriaLiveExempte(e)) return
  if (atheriaStationSure(e.x, e.y, e.z)) event.setCanceled(true)
})
