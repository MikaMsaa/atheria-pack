// Atheria - le mod des camouflages arrive sur K, déjà la touche des compétences. Une seule fois par installation, et
// seulement si elle est encore sur K : on la libère. Les camouflages s'ouvrent par le bouton de l'écran des accessoires.
var atheriaCamoToucheAttente = 75
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (atheriaCamoToucheAttente <= 0 || --atheriaCamoToucheAttente > 0) return
  try {
    if (JsonIO.read('kubejs/config/atheria_touche_camouflages.json')) return
    var Input = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
    Client.options.keyMappings.forEach(k => {
      if (String(k.getName()) == 'key.mcpskins.open_armory' && String(k.saveString()) == 'key.keyboard.k') Client.options.setKey(k, Input.UNKNOWN)
    })
    Java.loadClass('net.minecraft.client.KeyMapping').resetMapping()
    Client.options.save()
    JsonIO.write('kubejs/config/atheria_touche_camouflages.json', { fait: true })
  } catch (e) {
    console.error('[Atheria touche camouflages] ' + e)
  }
})
