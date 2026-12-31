// Atheria - les écrans de surveillance s'allument seuls quand on s'approche et s'éteignent quand on part (Mika 30/12, mur d'écrans).
// Chaque écran allumé redessine une petite vue du monde : 9 au plus, à moins de 12 blocs, les plus proches d'abord.
var ECRANS = { max: 9, loin: 12, F: null, S: null, allumes: {} }
ClientEvents.tick(event => {
  var p = event.player, l = p && p.level
  if (!l || p.tickCount % 20 != 7) return
  try {
    if (ECRANS.F === false) return
    if (!ECRANS.F) { ECRANS.F = Java.loadClass('net.geforcemods.securitycraft.blockentities.FrameBlockEntity'); ECRANS.H = Java.loadClass('net.geforcemods.securitycraft.entity.camera.FrameFeedHandler') }
    var vus = [], cx = Math.floor(p.x) >> 4, cz = Math.floor(p.z) >> 4
    for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) l.getChunk(cx + i, cz + j).getBlockEntities().values().forEach(be => {
      if (be instanceof ECRANS.F && be.getCurrentCamera() != null) vus.push([be.getBlockPos().distToCenterSqr(p.x, p.y + 1, p.z), be])
    })
    vus.sort((a, b) => a[0] - b[0]).forEach((v, n) => {
      var be = v[1], g = be.getCurrentCamera(), oui = n < ECRANS.max && v[0] < ECRANS.loin * ECRANS.loin && be.isOwnedBy(p), lie = be.hasClientInteracted() && ECRANS.H.hasFeed(g)
      if (oui && !lie) be.setCameraOnClientAndUpdate(g)
      else if (!oui && lie) { be.switchCameraOnClient(g, true) }
    })
  } catch (x) { ECRANS.F = false; console.error('[Atheria écrans] ' + x) }
})
