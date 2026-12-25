// ESSAI PC 25/12 (fil des sons) — sonde en plus, ecrite par le fil du PC, UNIQUEMENT dans la copie d'essai.
// La sonde principale ne note que la musique et les sons d'Atheria : celle-ci note la cloche de bloc musical
// (essai « playsound » lance par le serveur avec ou sans « execute at »).
NativeEvents.onEvent('net.neoforged.neoforge.client.event.sound.PlaySoundEvent', event => {
  try {
    var o = null; try { o = event.getOriginalSound() } catch (e) { }
    if (o == null) o = event.getSound()
    if (o == null) return
    var id = String(o.getLocation())
    if (id.indexOf('note_block.bell') < 0) return
    console.info('[SONDE] ' + Date.now() + (event.getSound() == null ? ' refuse ' : ' joue ') + String(o.getSource()).toLowerCase() + ' ' + id + ' en ' + o.getX().toFixed(1) + ' ' + o.getY().toFixed(1) + ' ' + o.getZ().toFixed(1))
  } catch (e) { }
})
