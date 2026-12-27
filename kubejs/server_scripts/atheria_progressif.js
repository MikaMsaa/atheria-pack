// Atheria - découverte progressive du HUD (Mika 2/12 : « ne pas surcharger le joueur d'informations, qu'il découvre
// petit à petit, surtout au début, qu'il ait le temps d'assimiler de manière intuitive »).
// Le serveur dit au HUD (mod atheria_hud, classe Rythme) où en est chaque joueur ; le HUD fait le reste :
//  debutant : sa première heure de jeu. Une seule information passagère à la fois (bannière, radio, note du carnet,
//             bandeau du jeu), 4 s de respiration entre deux, pas de bandeau « recette débloquée », les annonces de la
//             radio à tout le serveur au plus une toutes les 3 minutes, pas de « + N autres étapes » sous l'objectif ;
//  radio    : la radio de l'île lui parle. Avant, seuls ses messages personnels importants passent (objet de quête,
//             alliance). Ouverte quand il trouve Longoni, ou après 40 min de jeu ; la leçon « La radio » l'explique.
// Les joueurs qui avaient déjà joué avant cette mise à jour (30 min de jeu, didacticiel fini ou Longoni trouvée)
// gardent tout. Chaque joueur peut aussi tout afficher tout de suite (Options > Réglages auto Atheria > Affichage du HUD).
// Le temps compté est celui passé en jeu (hors arrivée protégée et vidéo d'intro), gardé dans ses données.
var PROG = {
  periode: 400,        // contrôle toutes les 20 s
  debutantSec: 3600,   // phase débutant : première heure de jeu
  radioSec: 2400,      // la radio s'ouvre au plus tard après 40 min
  ancienSec: 1800,     // à la mise à jour, 30 min déjà jouées = joueur installé
  envoye: {}
}

function atheriaProgLongoni(p) {
  return typeof atheriaDecouvertesDe === 'function' && atheriaDecouvertesDe(p).indexOf('longoni') >= 0
}

function atheriaProgInit(p) {
  var d = p.persistentData
  if (d.getBoolean('atheria_prog_init')) return
  d.putBoolean('atheria_prog_init', true)
  var sec = d.getInt('atheria_dida_sec')
  if (sec >= PROG.ancienSec || d.getBoolean('atheria_dida_fini') || atheriaProgLongoni(p)) d.putBoolean('atheria_prog_ancien', true)
  d.putInt('atheria_prog_sec', sec)
}

// joueur installé avant cette mise à jour : garde tout le HUD, et n'est pas tenu à la région d'arrivée (atheria_zones_histoire.js)
function atheriaProgAncien(p) {
  atheriaProgInit(p)
  return p.persistentData.getBoolean('atheria_prog_ancien')
}

function atheriaProgEtat(p) {
  atheriaProgInit(p)
  var d = p.persistentData
  var ancien = d.getBoolean('atheria_prog_ancien'), sec = d.getInt('atheria_prog_sec')
  return {
    debutant: !ancien && sec < PROG.debutantSec,
    radio: ancien || sec >= PROG.radioSec || atheriaProgLongoni(p),
    // l'objectif de quête (à droite) n'apparaît qu'après la première discussion avec Bakoutoubo (Mika 3/12)
    objectif: ancien || p.tags.contains('bakoutoubo_rencontre') || sec >= PROG.debutantSec
  }
}

// Utilisée par le didacticiel : pendant la première heure, une seule nouveauté toutes les 2 minutes
function atheriaProgDebutant(p) {
  return atheriaProgEtat(p).debutant
}

function atheriaProgEnvoyer(p, force) {
  var e = atheriaProgEtat(p), cle = (e.debutant ? 'd' : '-') + (e.radio ? 'r' : '-') + (e.objectif ? 'o' : '-')
  var avant = PROG.envoye[p.username]
  if (!force && avant === cle) return
  PROG.envoye[p.username] = cle
  atheriaHud(p, { t: 'progres', debutant: e.debutant, radio: e.radio, objectif: e.objectif })
  // la radio vient de s'ouvrir pendant la partie : la leçon l'explique (file du didacticiel, 2 min après la précédente)
  if (avant != null && avant.charAt(1) === '-' && e.radio && !p.persistentData.getBoolean('atheria_prog_ancien') && typeof atheriaDidaPlus === 'function')
    atheriaDidaPlus(p, 'radio')
  if (avant != null && avant !== cle) console.info('[Atheria progressif] ' + p.username + ' : ' + (e.debutant ? 'débutant' : 'installé') + ', radio ' + (e.radio ? 'ouverte' : 'fermée'))
}

PlayerEvents.loggedIn(event => {
  var p = event.player, nom = p.username
  atheriaProgInit(p)
  delete PROG.envoye[nom]
  // le mod du client est prêt quelques secondes après la connexion : on répète, comme pour la carte
  ;[10, 40, 200, 600].forEach(t => p.server.scheduleInTicks(t, () => {
    var q = p.server.getPlayerList().getPlayerByName(nom)
    if (q) atheriaProgEnvoyer(q, true)
  }))
})

PlayerEvents.loggedOut(event => {
  delete PROG.envoye[event.player.username]
})

ServerEvents.tick(event => {
  var server = event.server
  // objectif caché : il apparaît dans la seconde qui suit la discussion avec Bakoutoubo
  if (server.tickCount % 20 == 0) server.players.forEach(p => {
    var avant = PROG.envoye[p.username]
    if (avant && avant.charAt(2) === '-' && p.tags.contains('bakoutoubo_rencontre')) atheriaProgEnvoyer(p, false)
  })
  if (server.tickCount % PROG.periode) return
  server.players.forEach(p => {
    try {
      if (p.isSpectator()) return
      var d = p.persistentData
      if (!d.getBoolean('atheria_prog_ancien')) {
        // jour de l'ouverture (22/12) : l'attente dans la case puis la vidéo ne comptent pas non plus. Sinon, après
        // 20 min d'attente, les 4 rappels de Bakoutoubo étaient passés porte fermée et l'équipement de départ tombait
        // tout seul à la sortie (« 15 min de jeu sans Bakoutoubo »), avant même d'avoir vu le hameau.
        var enAttente = (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) || (typeof INTRO_VIDEO !== 'undefined' && INTRO_VIDEO.attente[p.username]) || p.tags.contains('atheria_ouverture_retenu')
        var sec = d.getInt('atheria_prog_sec')
        if (!enAttente && sec < PROG.debutantSec) d.putInt('atheria_prog_sec', sec + PROG.periode / 20)
        // Mika 6/12 (joueur qui ne lit rien) : tant qu'il n'a pas parlé à Bakoutoubo, rien d'autre ne lui dit quoi faire.
        // Rappel discret après 3 min de jeu, puis toutes les 5 min, 4 fois au plus.
        var vus = d.getInt('atheria_rappel_bakou')
        // (pas pour celui qui a filé droit jusqu'à Rayek : à Longoni, ce rappel le renvoyait au hameau ; ni pendant une
        // épreuve, atheriaDidaPret : il s'affichait par-dessus les feux de départ du rallye, vu sur un vrai jeu, 25/12)
        if (!enAttente && atheriaDidaPret(p) && !p.tags.contains('bakoutoubo_rencontre') && !p.tags.contains('q_ch1_checkpoint') && sec >= 180 && vus < 4 && sec >= d.getInt('atheria_rappel_bakou_sec')) {
          d.putInt('atheria_rappel_bakou', vus + 1)
          d.putInt('atheria_rappel_bakou_sec', sec + 300)
          atheriaHudBanniere(p, 'astuce', 'Le hameau', '', 'Le vieux Bakoutoubo t\'attend devant les cases, près de là où tu t\'es réveillé. Va lui parler : le chien te montre le chemin.')
        }
      }
      atheriaProgEnvoyer(p, false)
    } catch (e) {
      console.error('[Atheria progressif] ' + e)
    }
  })
})

// /hud_progressif <joueur> [debutant|installe] : voir ou régler l'étape d'un joueur (op)
ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var regler = (ctx, mode) => {
    var p = Arg.PLAYER.getResult(ctx, 'joueur'), d = p.persistentData
    atheriaProgInit(p)
    if (mode === 'debutant') {
      d.putBoolean('atheria_prog_ancien', false)
      d.putInt('atheria_prog_sec', 0)
    } else if (mode === 'installe') d.putBoolean('atheria_prog_ancien', true)
    atheriaProgEnvoyer(p, true)
    var e = atheriaProgEtat(p)
    ctx.source.sendSystemMessage(Text.of(p.username + ' : ' + (e.debutant ? 'débutant' : 'installé') + ', radio ' + (e.radio ? 'ouverte' : 'fermée') + ', ' + Math.round(d.getInt('atheria_prog_sec') / 60) + ' min comptées'))
    return 1
  }
  event.register(Commands.literal('hud_progressif').requires(src => src.hasPermission(2))
    .then(Commands.argument('joueur', Arg.PLAYER.create(event))
      .executes(ctx => regler(ctx, ''))
      .then(Commands.literal('debutant').executes(ctx => regler(ctx, 'debutant')))
      .then(Commands.literal('installe').executes(ctx => regler(ctx, 'installe')))))
})
