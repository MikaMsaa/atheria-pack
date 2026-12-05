// Atheria - repère « on peut lui parler » (bêta du 05/12, Mika : « il n'y a aucune indication de avec quel PNJ on peut
// dialoguer »). Toutes les 2 s, chaque joueur reçoit la liste des PNJ à dialogue à moins de 40 blocs (tags dialogue.<id>
// et enfant.<id> du mod Atheria Récit). Le mod atheria_hud (1.1.9) dessine une petite bulle au-dessus de leur tête.
// Rien n'est chargé de force, rien n'est écrit dans le monde : un simple message au client.
var PARLER = { periode: 40, rayon: 40, dernier: {} }

function atheriaParlerListe(p) {
  var r = PARLER.rayon, ids = []
  var boite = AABB.of(p.x - r, p.y - 24, p.z - r, p.x + r, p.y + 24, p.z + r)
  p.level.getEntitiesWithin(boite).forEach(e => {
    if (!e.isAlive() || e.isPlayer()) return
    var ok = false
    e.tags.forEach(t => { var s = '' + t; if (s.indexOf('dialogue.') == 0 || s.indexOf('enfant.') == 0) ok = true })
    if (ok) ids.push(Number(e.getId()))
  })
  return ids.sort().join(',')
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % PARLER.periode != 7) return
  server.players.forEach(p => {
    try {
      var liste = atheriaParlerListe(p), nom = '' + p.username
      // liste vide deux fois de suite : inutile de la renvoyer
      if (liste === '' && PARLER.dernier[nom] === '') return
      PARLER.dernier[nom] = liste
      atheriaHud(p, { t: 'parler', ids: liste })
    } catch (e) {
      console.warn('[Atheria parler] ' + e)
    }
  })
})

PlayerEvents.loggedOut(event => { delete PARLER.dernier['' + event.player.username] })
