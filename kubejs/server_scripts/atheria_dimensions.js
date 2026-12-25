// Atheria Zombie Edition : seul l'Overworld est jouable, plus l'arène du tournoi d'Angellow
// (atheria_live_tournoi.js y envoie et en ramène les joueurs). Le retour vers l'Overworld reste permis.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityTravelToDimensionEvent', event => {
  const d = '' + event.getDimension().location()
  if (d != 'minecraft:overworld' && d != 'atheria_arene:arene') event.setCanceled(true)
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
