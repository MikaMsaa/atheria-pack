// Atheria : le chien guide ne se blesse pas dans les défenses du district (chevaux de frise, barbelés) ni sur un feu de camp.
//
// Répétition du 23/12 (banc, 10 joueurs à la porte du district) : 1 chien tué en 5 s dans un cheval de frise à 14 blocs de
// la route (10 coups de 4), 1 autre blessé dans les barbelés. Le chien mort, son joueur n'a plus le choix de le garder.
// Essai du 23/12 (banc, 25 joueurs neufs qui sortent des cases) : 1 chien sur 25 mort en 20 s sur le feu de camp du
// hameau, 36 s après la sortie, sans que son joueur ait bougé.
// Il reste mortel pour tout le reste (chute, feu, lave, noyade, explosion, coups de son joueur) : Mika 18/12, « le même
// comportement qu'un chien normal ». Le mod l'épargne déjà des monstres et des autres joueurs.
// Le type de dégâts ne suffit pas : les barbelés frappent en « generic », comme /damage. On regarde donc aussi les blocs
// qu'il touche. Ne concerne que le chien guide ; un chien gardé devient un loup du jeu de base.
var CHIEN_DEFENSES = /^(mcwfences:.*cheval_de_frise|simply_traps:.*barbed_wire.*|minecraft:(soul_)?campfire)$/

function atheriaChienToucheDefense(e) {
  var b = e.getBoundingBox(), l = e.level
  for (var x = Math.floor(b.minX - 0.1); x <= Math.floor(b.maxX + 0.1); x++)
    for (var y = Math.floor(b.minY - 0.1); y <= Math.floor(b.maxY + 0.1); y++)
      for (var z = Math.floor(b.minZ - 0.1); z <= Math.floor(b.maxZ + 0.1); z++)
        if (CHIEN_DEFENSES.test('' + l.getBlock(x, y, z).id)) return true
  return false
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  // Jamais d'erreur qui sorte d'ici : elle remonterait dans le tick du chien, et le mod Neruina le figerait pour de bon
  // (banc du 23/12 : 7 chiens figés par une première version de ce script).
  try {
    var e = event.getEntity()
    if (e.level.isClientSide() || ('' + e.type) != 'atheria_accueil:chien_guide') return
    var s = event.getSource()
    if (s.actual != null) return
    var type = '' + s.getType()
    // « inFire » = feu de camp ou flamme : seul le feu de camp passe, grâce aux blocs touchés
    if ((type == 'cactus' || type == 'generic' || type == 'inFire') && atheriaChienToucheDefense(e)) event.setCanceled(true)
  } catch (err) { }
})
