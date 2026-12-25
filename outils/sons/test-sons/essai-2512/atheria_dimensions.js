// Atheria Zombie Edition : seul l'Overworld est jouable. Le retour vers l'Overworld reste permis
// pour un joueur qui serait encore dans une autre dimension sur un ancien monde.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityTravelToDimensionEvent', event => {
  var essaiDim = '' + event.getDimension().location(); if (essaiDim != 'minecraft:overworld' && essaiDim != 'minecraft:the_nether') event.setCanceled(true)   // ESSAI SONS 25/12 : Nether accepte, copie d'essai seulement
})

NativeEvents.onEvent('net.neoforged.neoforge.event.level.BlockEvent$PortalSpawnEvent', event => {
  event.setCanceled(true)
})

// Pas de phantoms : seuls les infectés et les bêtes hantent les nuits
ServerEvents.loaded(event => {
  event.server.runCommandSilent('gamerule doInsomnia false')
  // Audit qualité 4/12 : plus de « X a réalisé le progrès [...] » de Minecraft dans le chat (les bulles sont
  // déjà masquées côté client, atheria_toasts.js). Atheria annonce ses propres étapes (quêtes, radio, carnet).
  event.server.runCommandSilent('gamerule announceAdvancements false')
})
