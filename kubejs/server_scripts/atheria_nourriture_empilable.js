// Atheria (Mika 6/12) : « La nourriture qui ne se stack pas embête les joueurs, retire ce système ».
// Spoiled ne pose plus de minuteur (config/spoiled-common.toml, initializeSpoiling = false).
// Ce script retire le minuteur déjà posé sur la nourriture des joueurs (inventaire, sacs portés)
// pour qu'elle s'empile de nouveau avec la nourriture neuve.

var NOURRITURE = { type: null, periode: 100 }

function atheriaNourritureType() {
  if (NOURRITURE.type == null) {
    try {
      var R = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries'), RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
      NOURRITURE.type = R.DATA_COMPONENT_TYPE.get(RL.parse('spoiled:spoil_timer')) || false
    } catch (x) { NOURRITURE.type = false }
  }
  return NOURRITURE.type
}

function atheriaNourritureNettoie(stack, type, prof) {
  if (stack == null || stack.isEmpty()) return 0
  var n = 0
  if (stack.has(type)) { stack.remove(type); n++ }
  if (prof > 0) {
    try {
      var cap = stack.getCapability(Java.loadClass('net.neoforged.neoforge.capabilities.Capabilities$ItemHandler').ITEM)
      if (cap != null) for (var i = 0; i < cap.getSlots(); i++) {
        var s = cap.getStackInSlot(i)
        if (!s.isEmpty() && s.has(type)) {
          var c = s.copy(); c.remove(type)
          if (cap.extractItem(i, s.getCount(), false).getCount() > 0) cap.insertItem(i, c, false)
          n++
        }
      }
    } catch (x) {}
  }
  return n
}

ServerEvents.tick(event => {
  if (event.server.tickCount % NOURRITURE.periode) return
  var type = atheriaNourritureType()
  if (!type) return
  event.server.players.forEach(p => {
    try {
      var inv = p.getInventory(), n = 0
      for (var i = 0; i < inv.getContainerSize(); i++) n += atheriaNourritureNettoie(inv.getItem(i), type, 1)
      if (n > 0) inv.setChanged()
    } catch (e) {
      console.error('[Atheria nourriture] ' + e)
    }
  })
})
