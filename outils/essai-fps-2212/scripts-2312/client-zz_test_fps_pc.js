// ESSAI FPS PC (jamais dans le pack) : une ligne par seconde
var TFC = { n: 0 }
ClientEvents.tick(e => {
  if (++TFC.n % 20) return
  if (!Client.level || !Client.player) return
  console.info('[FPSL] fps=' + Client.getFps() + ' part=' + Client.particleEngine.countParticles() + ' pluie=' + Client.level.getRainLevel(1).toFixed(2) + ' ent=' + Client.level.getEntityCount())
})
