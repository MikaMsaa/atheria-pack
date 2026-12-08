// Atheria - /bug : le serveur demande les mesures du PC du joueur (mod atheria_reglages, RapportBug) une fois le retour
// enregistré. Rien ne part sans /bug.
NetworkEvents.dataReceived('atheria_bug_perf', event => {
  try {
    Java.loadClass('fr.atheria.reglages.RapportBug').demande(event.data.getInt('n'))
  } catch (e) {
    console.warn('[Atheria bug] mesures du PC : ' + e)
  }
})
