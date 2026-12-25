// Atheria - décor lointain qui passe devant le décor réel avec le shader (25/12).
// Avec un shader, Iris dessine le décor lointain de Distant Horizons dans des tampons à lui, branchés sur la profondeur
// de Distant Horizons. Quand le jeu recrée son image principale (fenêtre redimensionnée, plein écran, taille de
// l'interface), Iris rebranche tous ses tampons sur la nouvelle profondeur du jeu, ceux du décor lointain compris, et
// ne redonne celle de Distant Horizons que si son numéro a changé. Le décor lointain s'écrit alors dans la profondeur
// du jeu et passe devant le décor réel, les joueurs et les objets (colonnes étirées, à moitié transparentes) jusqu'au
// rechargement du shader.
// Ici : dès que l'image principale a été recréée, on annonce à Iris la profondeur du jeu (ce qu'il vient de brancher).
// À l'image suivante Distant Horizons redonne la sienne, Iris voit un numéro différent et la rebranche.
// shortcut: 2 appels Java par tick dans Rhino et jusqu'à 1 tick d'image fausse après un redimensionnement ; à porter
// en Java (mixin sur DHCompatInternal.reconnectDHTextures) à la prochaine version d'atheria_correctifs.
var TERRAIN_DH = { version: -1, iris: null, arret: false }

NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (TERRAIN_DH.arret) return
  // try obligatoire : une exception dans un NativeEvents client fait planter le jeu
  try {
    var cible = Client.getMainRenderTarget()
    var version = cible.iris$getDepthBufferVersion()
    if (version == TERRAIN_DH.version) return
    TERRAIN_DH.version = version
    if (!TERRAIN_DH.iris) TERRAIN_DH.iris = Java.loadClass('net.irisshaders.iris.Iris')
    var tuyau = TERRAIN_DH.iris.getPipelineManager().getPipelineNullable()
    var dh = tuyau ? tuyau.getDHCompat() : null
    var interne = dh ? dh.getInstance() : null
    if (interne && interne.shouldOverride) interne.reconnectDHTextures(cible.getDepthTextureId())
  } catch (e) {
    TERRAIN_DH.arret = true // Iris ou Distant Horizons d'une autre version : on n'insiste pas
    console.warn('[Atheria] terrain_shaders arrêté : ' + e)
  }
})
