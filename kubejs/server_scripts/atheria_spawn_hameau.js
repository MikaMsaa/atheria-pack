// Atheria - spawn du monde au hameau (Mika 8/12) : « fais en sorte que le spawn du monde soit dans le hameau, un joueur ayant
// détruit son lit, ou meurt sans avoir set son point de spawn sera automatiquement ramené au hameau ».
//  - Au démarrage du serveur, le point d'apparition du monde est posé devant la porte de la première case du hameau
//    (atheria_ouverture.js, cabanes[0].devant), rayon d'apparition 0 : on arrive pile au hameau, jamais à côté.
//  - À la réapparition, un joueur sans lit valide (aucun lit posé, lit cassé, lit d'une autre dimension) est remis au
//    hameau, debout devant la case, même si un autre mod l'a posé ailleurs.
// Seulement sur la carte d'Atheria : si le sol du hameau n'est pas là (monde plat, monde solo généré), rien ne change.
var HAMEAU = { x: 2411, y: 66, z: -2760, yaw: -90, actif: null }

function atheriaHameauPresent(level) {
  var BlockPos = Java.loadClass('net.minecraft.core.BlockPos')
  level.getChunk(HAMEAU.x >> 4, HAMEAU.z >> 4)
  var sol = level.getBlockState(new BlockPos(HAMEAU.x, HAMEAU.y - 1, HAMEAU.z))
  var pieds = level.getBlockState(new BlockPos(HAMEAU.x, HAMEAU.y, HAMEAU.z))
  return !sol.isAir() && !pieds.blocksMotion()
}

ServerEvents.loaded(event => {
  var server = event.server, level = server.overworld()
  try {
    HAMEAU.actif = atheriaHameauPresent(level)
  } catch (e) {
    console.warn('[Atheria hameau] sol illisible : ' + e)
  }
  if (!HAMEAU.actif) { console.info('[Atheria hameau] pas de hameau ici, spawn du monde inchangé'); return }
  var sp = level.getSharedSpawnPos()
  if (sp.getX() != HAMEAU.x || sp.getY() != HAMEAU.y || sp.getZ() != HAMEAU.z)
    server.runCommandSilent('execute in minecraft:overworld run setworldspawn ' + HAMEAU.x + ' ' + HAMEAU.y + ' ' + HAMEAU.z + ' ' + HAMEAU.yaw)
  server.runCommandSilent('gamerule spawnRadius 0')
  console.info('[Atheria hameau] spawn du monde au hameau ' + HAMEAU.x + ' ' + HAMEAU.y + ' ' + HAMEAU.z)
})

// lit (ou ancre) encore debout au point de réapparition du joueur ?
function atheriaHameauLitValide(p) {
  var pos = p.getRespawnPosition()
  if (!pos) return false
  var dim = p.server['getLevel(net.minecraft.resources.ResourceKey)'](p.getRespawnDimension())
  if (!dim) return false
  var id = String(dim.getBlockState(pos).getBlock().getDescriptionId())
  return /_bed$|sleeping_bag|hammock|respawn_anchor/.test(id)
}

PlayerEvents.respawned(event => {
  var p = event.player
  // après un /reload, ServerEvents.loaded ne repasse pas : on regarde le sol ici
  if (HAMEAU.actif === null) { try { HAMEAU.actif = atheriaHameauPresent(p.server.overworld()) } catch (e) { HAMEAU.actif = false } }
  if (!HAMEAU.actif) return
  // retour de l'End par le portail de fin : pas une mort
  try { if (event.endConquered) return } catch (e) {}
  var lit = false
  try { lit = atheriaHameauLitValide(p) } catch (e) { lit = false; console.warn('[Atheria hameau] lit illisible : ' + e) }
  if (lit) return
  p.server.scheduleInTicks(1, () => {
    if (!p.isAlive()) return
    p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + (HAMEAU.x + 0.5) + ' ' + HAMEAU.y + ' ' + (HAMEAU.z + 0.5) + ' ' + HAMEAU.yaw + ' 0')
  })
})
