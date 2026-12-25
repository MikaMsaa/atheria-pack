// priority: 0
// Balles TaCZ figées (test de charge du 6/12) : une balle tirée loin sort de la zone où le serveur fait vivre les entités
// (simulation-distance 6, soit ~96 blocs) et s'y arrête net au lieu de disparaître. Elle reste en mémoire, est envoyée aux
// joueurs proches et est sauvegardée avec le tronçon. Avec un seul tireur : ~300 balles figées en 15 minutes.
// Toutes les 5 secondes, les balles arrêtées hors de cette zone sont retirées (aucun effet en jeu : elles ne bougeaient plus).
var BALLES_FIGEES = { periode: 100, retirees: 0 }
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % BALLES_FIGEES.periode != 61 || server.players.isEmpty()) return
  try {
    server.getAllLevels().forEach(level => {
      var aRetirer = []
      level.getAllEntities().forEach(e => {
        if (('' + e.type) !== 'tacz:bullet') return
        if (!level.isPositionEntityTicking(e.blockPosition())) aRetirer.push(e)
      })
      aRetirer.forEach(e => { e.discard(); BALLES_FIGEES.retirees++ })
    })
  } catch (err) {
    console.warn('[Atheria balles figées] ' + err)
    BALLES_FIGEES.periode = 1200
  }
})
