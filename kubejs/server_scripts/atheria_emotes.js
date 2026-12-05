// Atheria - emotes des PNJ et des joueurs pendant les dialogues.
// /atheria_emote <cible> <emote> [durée en ticks] [ligne] [délai en ticks]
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
  var lancer = (ctx, duree, ligne, delai) => {
    var e = A.ENTITY.getResult(ctx, 'cible'), emote = A.STRING.getResult(ctx, 'emote')
    // délai (ticks) : deux gestes sur la même réplique s'enchaînent au lieu de s'écraser
    if (delai > 0) { e.server.scheduleInTicks(delai, () => { if (e.isAlive()) atheriaEmoteJouer(e, emote, duree, ligne) }); return 1 }
    return atheriaEmoteJouer(e, emote, duree, ligne) > 0 ? 1 : 0
  }
  // cible : sélecteur ou UUID (« {pnj} » dans un dialogue Récit), nom du joueur (« {joueur} »), @s
  event.register(Commands.literal('atheria_emote').requires(src => src.hasPermission(2))
    .then(Commands.argument('cible', A.ENTITY.create(event))
      .then(Commands.argument('emote', A.STRING.create(event))
        .executes(ctx => lancer(ctx, 0, 0, 0))
        .then(Commands.argument('duree', A.INTEGER.create(event))
          .executes(ctx => lancer(ctx, A.INTEGER.getResult(ctx, 'duree'), 0, 0))
          .then(Commands.argument('ligne', A.INTEGER.create(event))
            .executes(ctx => lancer(ctx, A.INTEGER.getResult(ctx, 'duree'), A.INTEGER.getResult(ctx, 'ligne'), 0))
            .then(Commands.argument('delai', A.INTEGER.create(event))
              .executes(ctx => lancer(ctx, A.INTEGER.getResult(ctx, 'duree'), A.INTEGER.getResult(ctx, 'ligne'), A.INTEGER.getResult(ctx, 'delai')))))))))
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

// Fouiller un coffre tant qu'il est ouvert : l'emote est prolongée toutes les 10 ticks tant que le menu reste ouvert,
// et coupée dès qu'il se ferme (fermeture par le joueur, par le serveur, mort, déconnexion).
var ATHERIA_FOUILLE = {}
function atheriaFouilleSuivre(p, menu) {
  var u = '' + p.uuid
  ATHERIA_FOUILLE[u] = menu
  var pas = () => {
    if (ATHERIA_FOUILLE[u] !== menu) return
    if (!p.isAlive() || p.hasDisconnected() || p.containerMenu !== menu) {
      delete ATHERIA_FOUILLE[u]
      atheriaEmoteJouer(p, 'stop', 0)
      return
    }
    atheriaEmoteJouer(p, 'sp_fouiller_dans_un_tas', 30)
    p.server.scheduleInTicks(10, pas)
  }
  pas()
}
PlayerEvents.chestOpened(event => {
  var p = event.player
  if (p.isSpectator()) return
  atheriaFouilleSuivre(p, p.containerMenu)
})
