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
    if (d.getString('e') == 'stop') ATHERIA_EMOTES.arreter(d.getInt('id'))
    else ATHERIA_EMOTES.jouer(d.getInt('id'), d.getString('e'), d.getInt('d'), d.getInt('l'))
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

// Soin du joueur local (bandage, pansement) : First Aid n'utilise l'objet que côté client, les autres ne le voient pas.
// On annonce le début et la fin au serveur, qui relaie l'emote aux joueurs proches (kubejs/server_scripts/atheria_emotes.js).
var ATHERIA_ACTIONS = null, ATHERIA_ACTION_ENVOYEE = ''
try {
  ATHERIA_ACTIONS = Java.loadClass('fr.atheria.emotes.Actions')
} catch (e) {
  console.error('[Atheria Emotes] actions absentes : ' + e)
}

ClientEvents.tick(event => {
  if (ATHERIA_ACTIONS == null || Client.player == null) return
  var a = '' + ATHERIA_ACTIONS.actionLocale()
  if (a == ATHERIA_ACTION_ENVOYEE) return
  ATHERIA_ACTION_ENVOYEE = a
  try {
    Client.player.sendData('atheria_action', { e: a })
  } catch (e) {
    console.error('[Atheria Emotes] ' + e)
  }
})
