// Atheria : invulnérabilité pendant toutes les cinématiques (Mika 01/12 : « les joueurs doivent être invulnérables
// durant toutes les cinématiques, sinon ça pourrait les frustrer »).
//
// Le mod Récit protège déjà ses cinématiques et ses dialogues (dégâts annulés, monstres sans cible, pas de recul),
// mais par l'événement de dégâts de NeoForge : First Aid répartit les dégâts sur le corps AVANT cet événement
// (même constat que la zone sûre du hameau, atheria_spawn_sur.js), donc un coup pouvait encore passer.
// Ici, chaque tick : tant qu'un joueur est dans une cinématique ou un dialogue Récit (intro, lunes, quêtes...),
// ou dans une cinématique lancée autrement et annoncée par atheriaCineProteger (vidéos des actes), il reçoit le
// drapeau vanilla « invulnérable », que First Aid respecte. À la fin, 3 s de grâce pour qu'il voie ce qui l'entoure
// avant d'être touché. Le drapeau n'est retiré qu'aux joueurs à qui ce script l'a donné (marque atheria_cine_inv),
// et jamais dans la zone sûre du hameau ni pendant l'arrivée protégée. /kill et le vide restent actifs.
var CINE_PROT = {
  Protection: Java.loadClass('fr.atheria.recit.Protection'),
  GRACE_MS: 3000,
  dedans: {} // nom -> true tant que Récit le protège (pour repérer la fin)
}

// À appeler pour une cinématique que Récit ne gère pas (vidéo, caméra scriptée) : invulnérable tout de suite,
// pendant « secondes » au plus. atheriaCineFin(p) l'arrête plus tôt (la grâce de 3 s s'applique quand même).
function atheriaCineProteger(p, secondes) {
  p.persistentData.putLong('atheria_cine_jusqua', Date.now() + Math.round(secondes * 1000))
  p.persistentData.putBoolean('atheria_cine_inv', true)
  if (!p.isInvulnerable()) p.setInvulnerable(true)
}
function atheriaCineFin(p) {
  p.persistentData.putLong('atheria_cine_jusqua', Date.now() + CINE_PROT.GRACE_MS)
}
// À appeler juste avant d'envoyer un film : ferme l'écran ouvert (coffre, sac, inventaire, carnet). Sinon le film attendait
// 3 s chez ce joueur, et son coffre restait ouvert côté serveur : l'inventaire ne répondait plus à l'ouverture suivante.
function atheriaCineEcranLibre(p) {
  try { p.closeMenu() } catch (e) { console.error('[Atheria ciné] écran de ' + p.username + ' : ' + e) }
}
// Vrai si ce script tient le joueur invulnérable (lu par atheria_spawn_sur.js et atheria_arrivee.js)
function atheriaCineProtege(p) {
  try { return p.persistentData.getBoolean('atheria_cine_inv') } catch (e) { return false }
}

ServerEvents.tick(event => {
  var now = Date.now()
  event.server.players.forEach(p => {
    if (p.isSpectator()) return
    var d = p.persistentData, nom = p.username
    var recit = false
    try { recit = CINE_PROT.Protection.protege(p) } catch (e) {}
    if (recit) CINE_PROT.dedans[nom] = true
    else if (CINE_PROT.dedans[nom]) { delete CINE_PROT.dedans[nom]; d.putLong('atheria_cine_jusqua', now + CINE_PROT.GRACE_MS) }
    var actif = recit || d.getLong('atheria_cine_jusqua') > now
    if (actif) {
      if (!d.getBoolean('atheria_cine_inv')) d.putBoolean('atheria_cine_inv', true)
      if (!p.isInvulnerable()) p.setInvulnerable(true)
    } else if (d.getBoolean('atheria_cine_inv')) {
      d.remove('atheria_cine_inv')
      d.remove('atheria_cine_jusqua')
      var hameau = typeof atheriaDansSpawnSur == 'function' && atheriaDansSpawnSur(p.level, p.x, p.z)
      var arrivee = typeof ARRIVEE == 'object' && ARRIVEE.attente[nom]
      if (!hameau && !arrivee && !p.isCreative()) p.setInvulnerable(false)
    }
  })
})

PlayerEvents.loggedOut(event => { delete CINE_PROT.dedans[event.player.username] })
