// ESSAI PC (jamais dans le pack, copies de test seulement) : son general a 0 pendant les essais.
// atheria_reglages_imposes.js remet le volume de Mika (34 %) au premier tick : on le recoupe juste apres, puis toutes les 5 s.
var ZSC = { n: 0, SS: Java.loadClass('net.minecraft.sounds.SoundSource') }
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', e => {
  if (++ZSC.n % 100 != 3) return
  try {
    var o = Client.options.getSoundSourceOptionInstance(ZSC.SS.MASTER)
    if (o.get() > 0) { o.set(0.0); Client.options.save(); console.info('[ESSAI] son general coupe') }
  } catch (err) { console.warn('[ESSAI] son : ' + err) }
})
