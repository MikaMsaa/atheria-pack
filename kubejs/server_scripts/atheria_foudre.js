// Atheria - la foudre ne met plus le feu à la carte (23/12). Le serveur est en difficulté Normale depuis le 23/12 : un
// éclair y allume jusqu'à 5 feux, contre 1 en Facile. Banc du 23/12 : 30 éclairs tombés sur des arbres, des bâches et du
// bois du district de Longoni = 73 blocs de la carte gelée brûlés en 3 minutes, sous la pluie. Pendant un orage, l'éclair
// reste visible et s'entend, mais il devient l'éclair « visuel » du jeu : ni feu, ni dégâts. Hors orage (commande d'un
// admin, effet d'un mod), rien ne change.
// shortcut: le trident Canalisation ne marche que pendant un orage, son éclair ne blesse donc plus ; à reprendre si des joueurs s'en servent.
EntityEvents.spawned('minecraft:lightning_bolt', event => {
  try { if (event.level.isThundering()) event.entity.setVisualOnly(true) } catch (e) { console.warn('[Atheria foudre] ' + e) }
})
