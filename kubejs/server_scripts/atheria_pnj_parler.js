// Atheria - repère « on peut lui parler » (bêta du 05/12, Mika : « il n'y a aucune indication de avec quel PNJ on peut
// dialoguer »). Toutes les 2 s, chaque joueur reçoit la liste des PNJ à dialogue à moins de 40 blocs (tags dialogue.<id>
// et enfant.<id> du mod Atheria Récit). Le mod atheria_hud (1.1.9) dessine une petite bulle au-dessus de leur tête.
// 06/12 (Mika, accessibilité) : rayon 80 blocs et positions jointes (champ pos « id:x:z,... »), pour que atheria_hud
// 1.1.12 les montre aussi sur la boussole, la minicarte et la carte. La bulle au-dessus de la tête reste limitée à 40 m
// par le client (64 m pour le PNJ de l'étape). Coût : une boîte de 160 x 48 x 160 par joueur toutes les 2 s, entités
// déjà chargées seulement.
// Rien n'est chargé de force, rien n'est écrit dans le monde : un simple message au client.
var PARLER = { periode: 40, rayon: 80, dernier: {} }

function atheriaParlerListe(p) {
  var r = PARLER.rayon, ids = []
  var boite = AABB.of(p.x - r, p.y - 24, p.z - r, p.x + r, p.y + 24, p.z + r)
  p.level.getEntitiesWithin(boite).forEach(e => {
    if (!e.isAlive() || e.isPlayer()) return
    var ok = false
    e.tags.forEach(t => { var s = '' + t; if (s.indexOf('dialogue.') == 0 || s.indexOf('enfant.') == 0) ok = true })
    if (!ok) return
    // à plat dans un cercle (la boîte est carrée)
    var dx = e.x - p.x, dz = e.z - p.z
    if (dx * dx + dz * dz > r * r) return
    ids.push({ id: Number(e.getId()), x: Math.round(e.x), z: Math.round(e.z) })
  })
  ids.sort((a, b) => a.id - b.id)
  return { ids: ids.map(i => i.id).join(','), pos: ids.map(i => i.id + ':' + i.x + ':' + i.z).join(',') }
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % PARLER.periode != 7) return
  server.players.forEach(p => {
    try {
      var liste = atheriaParlerListe(p), nom = '' + p.username
      // liste vide deux fois de suite : inutile de la renvoyer
      if (liste.ids === '' && PARLER.dernier[nom] === '') return
      PARLER.dernier[nom] = liste.ids
      atheriaHud(p, { t: 'parler', ids: liste.ids, pos: liste.pos })
    } catch (e) {
      console.warn('[Atheria parler] ' + e)
    }
  })
})

PlayerEvents.loggedOut(event => { delete PARLER.dernier['' + event.player.username] })
