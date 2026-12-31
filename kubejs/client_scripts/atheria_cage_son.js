// Atheria - le son d'entrée de la cage de Rayade, 9 s, pendant la cinématique (atheria_cage.js côté serveur).
// Mika 31/12 : « ça ne doit pas être compté comme une musique, certains joueurs ont baissé leurs sons, faut faire en sorte que tout le monde entende ».
//  - catégorie MASTER : aucun curseur (Musique, Ambiance, Joueurs...) ne le baisse, seul le volume général compte ;
//  - volume général sous 34 % (celui livré avec le pack), même coupé : mis à 34 % pendant ces 9 s, puis rendu.
//    Il faut passer par l'option : à 0, le jeu coupe au tick suivant tout son de cette catégorie, même si le gain est remonté.
//  - force 0,56 : « pas trop fort, bien dosé » (Mika 31/12) : -19 LUFS avant le volume général, comme les signaux et la vidéo d'ouverture (fusil -11,5, musique d'attaque -28).
var ATHERIA_CAGE_SON = { fin: 0, avant: 0, plancher: 0.34, force: 0.56 }

function atheriaCageVolume() { return Client.options.getSoundSourceOptionInstance(Java.loadClass('net.minecraft.sounds.SoundSource').MASTER) }
function atheriaCageRendre() {
  var s = ATHERIA_CAGE_SON
  if (!s.fin) return
  s.fin = 0
  try { if (s.avant >= 0 && Math.abs(atheriaCageVolume().get() - s.plancher) < 0.001) atheriaCageVolume().set(s.avant) }   // changé entre-temps par le joueur : on n'y touche pas
  catch (x) { console.error('[Atheria cage] volume : ' + x) }
}
NetworkEvents.dataReceived('atheria_cage_son', event => {
  try {
    atheriaCageRendre()
    var SS = Java.loadClass('net.minecraft.sounds.SoundSource'), sm = Client.getSoundManager(), s = ATHERIA_CAGE_SON, v = atheriaCageVolume().get()
    sm.stop(null, SS.MUSIC)   // jamais par-dessus la musique de fond, qui revient toute seule
    s.avant = v < s.plancher ? v : -1
    s.fin = Date.now() + 9200
    if (s.avant >= 0) atheriaCageVolume().set(s.plancher)
    sm.play(new (Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance'))(Java.loadClass('net.minecraft.resources.ResourceLocation').parse('atheria_cage:entree'), SS.MASTER, s.force, 1,
      Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance').createUnseededRandom(), false, 0, Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance$Attenuation').NONE, 0, 0, 0, true))
  } catch (x) { atheriaCageRendre(); console.error('[Atheria cage] son : ' + x) }
})
ClientEvents.tick(event => { if (ATHERIA_CAGE_SON.fin && Date.now() > ATHERIA_CAGE_SON.fin) atheriaCageRendre() })
ClientEvents.loggedOut(event => atheriaCageRendre())
