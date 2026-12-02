// Atheria - reçoit les emotes annoncées par le serveur (kubejs/server_scripts/atheria_emotes.js) et les passe au mod atheria_emotes.
var ATHERIA_EMOTES = null
try {
  ATHERIA_EMOTES = Java.loadClass('fr.atheria.emotes.Emotes')
} catch (e) {
  console.error('[Atheria Emotes] mod absent : ' + e)
}

NetworkEvents.dataReceived('atheria_emote', event => {
  if (ATHERIA_EMOTES == null) return
  try {
    var d = event.data
    ATHERIA_EMOTES.jouer(d.getInt('id'), d.getString('e'), d.getInt('d'))
  } catch (e) {
    console.error('[Atheria Emotes] ' + e)
  }
})
