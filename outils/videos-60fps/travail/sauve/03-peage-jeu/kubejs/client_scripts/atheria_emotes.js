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
    ATHERIA_EMOTES.jouer(d.getInt('id'), d.getString('e'), d.getInt('d'), d.getInt('l'))
  } catch (e) {
    console.error('[Atheria Emotes] ' + e)
  }
})

// PNJ cachés pour ce joueur (kubejs/server_scripts/atheria_pnj_masques.js)
var ATHERIA_MASQUES = null
try {
  ATHERIA_MASQUES = Java.loadClass('fr.atheria.emotes.Masques')
} catch (e) {
  console.error('[Atheria Masques] mod absent : ' + e)
}

NetworkEvents.dataReceived('atheria_masques', event => {
  if (ATHERIA_MASQUES == null) return
  try {
    ATHERIA_MASQUES.definir(event.data.getString('u'))
  } catch (e) {
    console.error('[Atheria Masques] ' + e)
  }
})
