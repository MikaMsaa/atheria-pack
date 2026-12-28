// Atheria - arrivée protégée, côté joueur (voir server_scripts/atheria_arrivee.js).
// Prévient le serveur quand le terrain autour du joueur est reçu et affiché depuis une seconde.
var atheriaArrivee = { envoye: false, pret: 0, joueur: null }
ClientEvents.tick(event => {
  var p = Client.player, niveau = Client.level
  if (!p || !niveau) { atheriaArrivee.envoye = false; atheriaArrivee.pret = 0; return }
  // nouvelle connexion (le joueur client change à chaque arrivée) : on recommence
  if (atheriaArrivee.joueur !== p) { atheriaArrivee.joueur = p; atheriaArrivee.envoye = false; atheriaArrivee.pret = 0 }
  if (atheriaArrivee.envoye) return
  try {
    if (Client.screen && /ReceivingLevelScreen|LevelLoadingScreen|ConnectScreen/.test('' + Client.screen)) { atheriaArrivee.pret = 0; return }
    var cx = Math.floor(p.x) >> 4, cz = Math.floor(p.z) >> 4, ok = true
    var cache = niveau.getChunkSource()
    for (var i = -1; i <= 1 && ok; i++) for (var j = -1; j <= 1 && ok; j++) if (!cache.hasChunk(cx + i, cz + j)) ok = false
    if (ok && !Client.levelRenderer.isSectionCompiled(p.blockPosition())) ok = false
    atheriaArrivee.pret = ok ? atheriaArrivee.pret + 1 : 0
    if (atheriaArrivee.pret >= 20) {
      p.sendData('atheria_arrivee_pret', {})
      atheriaArrivee.envoye = true
    }
  } catch (e) {
    // en cas d'erreur, on libère tout de suite plutôt que de bloquer le joueur
    p.sendData('atheria_arrivee_pret', {})
    atheriaArrivee.envoye = true
    console.error('[Atheria arrivée] ' + e)
  }
})

// La une du journal à la connexion (Mika 18/12) : le serveur tient le joueur à l'abri tant qu'elle est ouverte.
// On le prévient dès qu'elle est fermée (bouton, Échap), ou au bout de 3 s si elle n'a pas pu s'ouvrir.
var atheriaJournalUne = { attente: 0, vue: false }
NetworkEvents.dataReceived('atheria_journal_ouvert', event => { atheriaJournalUne.attente = Date.now(); atheriaJournalUne.vue = false })
ClientEvents.tick(event => {
  if (!atheriaJournalUne.attente) return
  var p = Client.player
  if (!p) { atheriaJournalUne.attente = 0; return }
  var ouverte = Client.screen != null && /fr\.atheria\.(hud\.Menus|journal\.)/.test('' + Client.screen)
  if (ouverte) { atheriaJournalUne.vue = true; return }
  if (atheriaJournalUne.vue || Date.now() - atheriaJournalUne.attente > 3000) {
    atheriaJournalUne.attente = 0
    p.sendData('atheria_journal_ferme', {})
  }
})
