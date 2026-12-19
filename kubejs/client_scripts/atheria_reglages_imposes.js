// Atheria - PROVISOIRE, pour calibrer (Mika 19/12) : tous les joueurs ont les touches et le son de Mika, à chaque lancement.
// Graphismes et RAM restent réglés automatiquement chez chacun (Atheria Réglages).
// À la sortie, sur le feu vert de Mika : mettre ATHERIA_IMPOSER à false. Chacun garde alors ses propres réglages.
var ATHERIA_IMPOSER = true
// Volumes de Mika (options.txt de son instance Atheria, relevé le 19/12). Son volume général était à 0 (son coupé) : 34 %, celui du pack.
var ATHERIA_SON_MIKA = { MASTER: 0.33651697019867555, MUSIC: 0.2035541373239438, RECORDS: 0.7, WEATHER: 0.65, BLOCKS: 0.7, HOSTILE: 0.9, NEUTRAL: 0.7, PLAYERS: 0.85, AMBIENT: 0.7, VOICE: 0.26228543133802834 }
var atheriaImposerFait = false

NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (atheriaImposerFait || !ATHERIA_IMPOSER) return
  atheriaImposerFait = true
  try {
    var SoundSourceImp = Java.loadClass('net.minecraft.sounds.SoundSource')
    Object.keys(ATHERIA_SON_MIKA).forEach(nom => Client.options.getSoundSourceOptionInstance(SoundSourceImp[nom]).set(ATHERIA_SON_MIKA[nom]))
    Client.options.save()
    // Touches : Atheria Accueil réapplique config/atheria_accueil/touches.txt (touches de Mika) au lancement quand
    // touches.fait ne porte pas le numéro de version ; on le remplace pour que ce soit le cas à chaque lancement.
    JsonIO.write('config/atheria_accueil/touches.fait', { imposees: true })
  } catch (err) {
    console.error('[Atheria] réglages imposés : ' + err)
  }
})
