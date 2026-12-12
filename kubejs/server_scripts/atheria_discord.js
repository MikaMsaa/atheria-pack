// Atheria - lien avec le Discord d'Atheria (mod serveur atheria_discord, fil « Relier le serveur à Discord », 12/12).
// Le mod publie seul le compteur, l'état du serveur, le chat et le journal du soir « Mayotte Dernière ».
// Les scripts lui passent en plus ce que seul KubeJS sait : messages radio, primes, faits du journal de l'île, hordes.
// Sans le mod (monde solo, ou serveur sans jeton Discord), atheriaDiscord ne fait rien.
var ATHERIA_DISCORD = null
try { ATHERIA_DISCORD = Java.loadClass('fr.atheria.discord.Discord') } catch (e) { ATHERIA_DISCORD = null }

function atheriaDiscord(action) {
  if (!ATHERIA_DISCORD) return
  try {
    action(ATHERIA_DISCORD)
  } catch (e) {
    console.warn('[Atheria Discord] ' + e)
  }
}
