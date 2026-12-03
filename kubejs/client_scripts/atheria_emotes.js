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

// PNJ animés par Fresh Animations (kubejs/assets/easy_npc/emf/cem/humanoid.jem) : pendant une emote, les animations EMF
// de ce PNJ sont mises en pause, sinon elles écraseraient le geste. Les joueurs ne sont pas concernés (playerAnimator
// et EMF Compat s'en occupent).
try {
  if (ATHERIA_EMOTES != null) {
    var ATHERIA_EMF = Java.loadClass('traben.entity_model_features.EMFAnimationApi')
    ATHERIA_EMF.registerPauseCondition(e => {
      try {
        if (e.isPlayer === undefined || e.isPlayer()) return false
        var a = ATHERIA_EMOTES.pour(e)
        return a != null && a.isActive()
      } catch (x) { return false }
    })
  }
} catch (e) {
  console.error('[Atheria Emotes] EMF : ' + e)
}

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
