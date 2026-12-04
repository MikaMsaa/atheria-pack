// Atheria - toutes les portes s'ouvrent à la main (Mika 30/11 : « je veux qu'on puisse toutes les ouvrir avec un simple
// clic droit (comme avec les portes en bois), la grande majorité nécessite de poser un bouton pour être ouverte »).
// Clic droit sur une porte qui d'habitude demande de la redstone (fer, métal de Macaw, portes verrouillées de Create
// Deco…) : elle s'ouvre ou se ferme, les deux moitiés, avec son bruit, et sa voisine si c'est une porte double.
// Accroupi avec un bloc en main : on pose le bloc comme d'habitude. Les portes en bois ne changent pas.
// Restent fermées à la main : les zones de PORTES_FERMEES (cellules de la prison de Majicavo, ouvertes par la soirée
// d'assaut, atheria_live_assaut.js), et plus tard les portes à clé du découpage des zones.
var PORTES_FERMEES = [
  // [nom, x1, y1, z1, x2, y2, z2]
  ['cellules de Majicavo', 2295, 72, -2077, 2305, 75, -2069]
]
var PORTES_DOOR = Java.loadClass('net.minecraft.world.level.block.DoorBlock')
var PORTES_PROP = Java.loadClass('net.minecraft.world.level.block.state.properties.BlockStateProperties')

function atheriaPorteFermee(x, y, z) {
  for (var i = 0; i < PORTES_FERMEES.length; i++) {
    var r = PORTES_FERMEES[i]
    if (x >= r[1] && x <= r[4] && y >= r[2] && y <= r[5] && z >= r[3] && z <= r[6]) return r[0]
  }
  return null
}

// porte double : la porte d'à côté, même orientation, charnière opposée
function atheriaPorteVoisine(level, pos, state) {
  var f = state.getValue(PORTES_PROP.HORIZONTAL_FACING), h = '' + state.getValue(PORTES_PROP.DOOR_HINGE)
  var cote = h == 'left' ? f.getClockWise() : f.getCounterClockWise()
  var vp = pos.relative(cote), vs = level.getBlockState(vp)
  if (!(vs.getBlock() instanceof PORTES_DOOR)) return null
  if (vs.getValue(PORTES_PROP.HORIZONTAL_FACING) != f || '' + vs.getValue(PORTES_PROP.DOOR_HINGE) == h) return null
  if ('' + vs.getValue(PORTES_PROP.DOUBLE_BLOCK_HALF) != '' + state.getValue(PORTES_PROP.DOUBLE_BLOCK_HALF)) return null
  return [vp, vs]
}

BlockEvents.rightClicked(event => {
  var b = event.block, st = b.blockState, blk = st.getBlock()
  if (!(blk instanceof PORTES_DOOR) || blk.type().canOpenByHand()) return
  var p = event.player
  if (p.isShiftKeyDown() && !event.item.isEmpty()) return
  // event.cancel() arrête le script tout de suite (KubeJS) : il vient en dernier
  if ('' + event.hand == 'MAIN_HAND') {
    var level = event.level, pos = b.pos
    if (atheriaPorteFermee(b.x, b.y, b.z)) atheriaHudAction(p, '' + b.id, 'Verrouillée. Elle ne s\'ouvre pas à la main.', 'rouge')
    else {
      var ouvrir = !st.getValue(PORTES_PROP.OPEN)
      var v = atheriaPorteVoisine(level, pos, st)
      blk.setOpen(p, level, st, pos, ouvrir)
      if (v && v[1].getValue(PORTES_PROP.OPEN) != ouvrir && !atheriaPorteFermee(v[0].x, v[0].y, v[0].z)) v[1].getBlock().setOpen(p, level, v[1], v[0], ouvrir)
      p.swing()
    }
  }
  event.cancel()
})
