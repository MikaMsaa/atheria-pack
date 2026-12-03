// Atheria - emotes des PNJ et des joueurs pendant les dialogues.
// /atheria_emote <cible> <emote> [durée en ticks] [ligne]
//   ligne : l'emote attend que le dialogue ouvert affiche cette réplique (0 = la première, tout de suite).
//   cible : UUID d'un PNJ (« {pnj} » dans un dialogue Récit), nom d'un joueur (« {joueur} ») ou @s.
// Le serveur ne fait qu'annoncer « tel personnage joue telle emote » aux joueurs proches ; le mod client
// atheria_emotes (fichiers du dossier emotes/ du pack) fait l'animation, sur les PNJ comme sur les joueurs.
var ATHERIA_EMOTE_PORTEE = 64

function atheriaEmoteJouer(entite, emote, duree, ligne) {
  if (!entite) return 0
  var n = 0
  try {
    var niveau = entite.level, joueurs = entite.server.getPlayerList().getPlayers()
    for (var i = 0; i < joueurs.size(); i++) {
      var p = joueurs.get(i)
      if (p.level != niveau || p.distanceToSqr(entite) > ATHERIA_EMOTE_PORTEE * ATHERIA_EMOTE_PORTEE) continue
      p.sendData('atheria_emote', { id: entite.getId(), e: String(emote), d: duree | 0, l: ligne | 0 })
      n++
    }
  } catch (x) {
    console.error('[Atheria Emotes] ' + x)
  }
  return n
}

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, A = event.arguments
  var lancer = (ctx, duree, ligne) => {
    var e = A.ENTITY.getResult(ctx, 'cible'), emote = A.STRING.getResult(ctx, 'emote')
    return atheriaEmoteJouer(e, emote, duree, ligne) > 0 ? 1 : 0
  }
  // cible : sélecteur ou UUID (« {pnj} » dans un dialogue Récit), nom du joueur (« {joueur} »), @s
  event.register(Commands.literal('atheria_emote').requires(src => src.hasPermission(2))
    .then(Commands.argument('cible', A.ENTITY.create(event))
      .then(Commands.argument('emote', A.STRING.create(event))
        .executes(ctx => lancer(ctx, 0, 0))
        .then(Commands.argument('duree', A.INTEGER.create(event))
          .executes(ctx => lancer(ctx, A.INTEGER.getResult(ctx, 'duree'), 0))
          .then(Commands.argument('ligne', A.INTEGER.create(event))
            .executes(ctx => lancer(ctx, A.INTEGER.getResult(ctx, 'duree'), A.INTEGER.getResult(ctx, 'ligne'))))))))
})

// Emotes d'action vues par les autres.
// Secours et achèvement First Aid : calculés par chaque client (accroupi, objet tenu, joueur à terre), sans paquet.
// Soin avec un bandage : seul le client du joueur le sait ; il l'annonce, on relaie aux autres (pas à lui).
var ATHERIA_ACTIONS_OK = { '': true, 'sp_se_bander_le_bras': true }
NetworkEvents.dataReceived('atheria_action', event => {
  var p = event.player
  if (!p) return
  var a = '' + event.data.getString('e')
  if (!ATHERIA_ACTIONS_OK[a]) return
  try {
    var joueurs = p.server.getPlayerList().getPlayers()
    for (var i = 0; i < joueurs.size(); i++) {
      var q = joueurs.get(i)
      if (q == p || q.level != p.level || q.distanceToSqr(p) > ATHERIA_EMOTE_PORTEE * ATHERIA_EMOTE_PORTEE) continue
      q.sendData('atheria_emote', { id: p.getId(), e: a == '' ? 'stop' : a, d: 600, l: 0 })
    }
  } catch (x) {
    console.error('[Atheria Emotes] ' + x)
  }
})

// Fouiller un coffre tant qu'il est ouvert.
PlayerEvents.chestOpened(event => {
  if (event.player.isSpectator()) return
  atheriaEmoteJouer(event.player, 'sp_fouiller_dans_un_tas', 1200)
})
PlayerEvents.chestClosed(event => {
  atheriaEmoteJouer(event.player, 'stop', 0)
})
