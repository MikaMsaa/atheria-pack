// Atheria - parler à un PNJ à travers l'herbe (revue du chapitre 1, 11/12, vu avec le vrai jeu devant Kamel).
// Dans Minecraft, une touffe d'herbe entre le joueur et un personnage prend le clic à sa place : le joueur vise Kamel,
// clique, et rien ne se passe. Kamel, les Veilleurs et tous les PNJ posés hors des villes sont entourés d'herbe sèche.
// Un débutant ne peut pas le deviner. Ici, un clic droit sur une plante sans volume (herbe, fleur, buisson) derrière
// laquelle se tient un PNJ à dialogue, dans l'axe du regard et à portée de main, compte comme un clic sur ce PNJ.
// Rien n'est changé sur la carte.
var PNJ_HERBE = { portee: 4.5 }

BlockEvents.rightClicked(event => {
  if ('' + event.hand != 'MAIN_HAND') return
  var p = event.player, b = event.block
  if (!p || p.isSpectator()) return
  var fait = false
  try {
    if (b.entity) return
    if (!b.blockState.getCollisionShape(b.level, b.pos).isEmpty()) return
    var oeil = p.getEyePosition(), bout = oeil.add(p.getLookAngle().scale(PNJ_HERBE.portee))
    var vise = null, pres = 1e9
    p.level.getEntities(p, p.getBoundingBox().inflate(PNJ_HERBE.portee + 1)).forEach(x => {
      var parle = false
      x.tags.forEach(t => { if (('' + t).indexOf('dialogue.') == 0) parle = true })
      if (!parle) return
      var touche = x.getBoundingBox().inflate(0.1).clip(oeil, bout)
      if (!touche.isPresent()) return
      var d = touche.get().distanceTo(oeil)
      if (d < pres) { pres = d; vise = x }
    })
    if (!vise) return
    p.interactOn(vise, event.hand)
    fait = true
  } catch (e) {
    console.warn('[Atheria PNJ herbe] ' + e)
  }
  if (fait) event.cancel()   // en dernier et hors du try : cancel() quitte la fonction
})
