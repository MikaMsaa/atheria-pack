// Atheria - emotes des PNJ et des joueurs pendant les dialogues.
// /atheria_emote <cible> <emote> [durée en ticks] [ligne] [délai en ticks]
//   ligne : l'emote attend que le dialogue ouvert affiche cette réplique (0 = la première, tout de suite).
//   cible : UUID d'un PNJ (« {pnj} » dans un dialogue Récit), nom d'un joueur (« {joueur} ») ou @s.
// Le serveur ne fait qu'annoncer « tel personnage joue telle emote » aux joueurs proches ; le mod client
// atheria_emotes (fichiers du dossier emotes/ du pack) fait l'animation, sur les PNJ comme sur les joueurs.
var ATHERIA_EMOTE_PORTEE = 64

// Naturel (Mika 3/12 : « certains PNJ font plusieurs fois la même emote, ce n'est pas naturel ») :
//  - un geste ponctuel (salut, signe de tête, sursaut...) n'est joué qu'UNE fois, même si la durée demandée est plus
//    longue que lui : le mod client le rejouerait en boucle jusqu'à la durée ;
//  - un personnage ne salue pas deux fois de suite : un second salut dans la minute est ignoré ;
//  - le même geste redemandé juste après s'être terminé est remplacé par un geste voisin (familles ci-dessous).
var ATHERIA_EMOTE_NATUREL = {
  // longueur en ticks des gestes ponctuels (fichiers emotes/*.json, isLoop absent ou faux)
  ponctuels: {
    // gestes d'expression : rejoués en boucle ils sonnent faux (les gestes de travail, eux, se répètent : creuser, manger…)
    sp_bonjour: 29, saluer: 27, saluer_gauche: 27, sp_au_revoir: 27, sp_salut_militaire: 34, s_incliner: 55,
    sursauter: 21, sp_oui_de_la_tete: 41, sp_non_de_la_tete: 33, sp_hausser_les_epaules: 26, rire: 93,
    sp_refus_en_colere: 76, sp_pas_compris: 42, sp_regarder_derriere: 41, sp_s_excuser: 58, sp_se_prendre_la_tete: 86,
    t_es_fou: 71, bailler: 42, bien_mange: 31, s_essuyer_le_front: 25, se_gratter: 56, fouiller_poches: 41,
    allumer_radio: 41, donner_cachet: 61, avoir_peur: 106, releve_rapide: 35, sp_se_bander_le_bras: 56, scanner_corps: 142
  },
  saluts: ['sp_bonjour', 'saluer', 'saluer_gauche', 'sp_faire_signe', 'sp_salut_militaire'],
  salutEcart: 60000,
  // gestes interchangeables : le suivant de la liste remplace un geste répété
  familles: [
    ['sp_parler_en_gesticulant', 'sp_poings_sur_les_hanches', 'sp_hausser_les_epaules', 'sp_oui_de_la_tete'],
    ['sp_pencher_la_tete', 'sp_se_gratter_la_tete', 'sp_reflechir'],
    ['sp_calmer', 'mains_en_avant']
  ],
  repetitionEcart: 20000,
  memoire: {}
}

// renvoie le geste à jouer et sa durée, ou null si le geste ne doit pas être joué
function atheriaEmoteNaturel(entite, emote, duree) {
  var N = ATHERIA_EMOTE_NATUREL, id = String(entite.getId()), now = Date.now()
  var m = N.memoire[id] || (N.memoire[id] = { salut: 0, dernier: '', fin: 0, quand: 0 })
  var salut = N.saluts.indexOf(emote) >= 0
  // un seul salut par minute et par personnage : ni un deuxième salut différent, ni le même refait une fois fini
  if (salut && now - m.salut < N.salutEcart && (m.dernier != emote || now > m.fin)) return null
  if (m.dernier == emote && now > m.fin && now - m.quand < N.repetitionEcart) {
    // le même geste, une fois le précédent terminé : un salut n'est pas refait, un geste de parole est varié
    if (salut) return null
    for (var i = 0; i < N.familles.length; i++) {
      var k = N.familles[i].indexOf(emote)
      if (k >= 0) { emote = N.familles[i][(k + 1) % N.familles[i].length]; break }
    }
  }
  var court = N.ponctuels[emote]
  if (court && (duree | 0) > court) duree = 0   // une seule fois, à sa longueur
  if (salut) m.salut = now
  m.dernier = emote; m.quand = now; m.fin = now + ((duree | 0) > 0 ? duree : (court || 60)) * 50
  // la mémoire ne grossit pas : les entités disparues sont oubliées de temps en temps
  if (Object.keys(N.memoire).length > 400) N.memoire = {}
  return { e: emote, d: duree | 0 }
}

function atheriaEmoteJouer(entite, emote, duree, ligne) {
  if (!entite) return 0
  var n = 0
  try {
    var g = atheriaEmoteNaturel(entite, String(emote), duree | 0)
    if (!g) return 0
    emote = g.e; duree = g.d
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
