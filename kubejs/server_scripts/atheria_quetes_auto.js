// Atheria - quêtes qui se valident toutes seules (Mika 6/12 au soir : « les quêtes de ventes de puff, et toutes où il faut
// valider une commande, ne sont pas intuitives : un item déjà trouvé doit être validé dans les quêtes ; toutes les quêtes où
// il y a une commande en récompense doivent être validées automatiquement » ; « les objets de quêtes placés dans un sac à
// dos porté ou dans l'inventaire sont comptés comme perdus »).
//  1. RÉCOMPENSES : data.snbt passe à default_autoclaim_rewards « enabled » (FTB les donne dès la quête finie). Pour les
//     quêtes finies AVANT ce changement et jamais réclamées, ce script les réclame à la connexion puis toutes les 30 s.
//  2. OBJETS À REMETTRE : une tâche « objet » ouverte se remplit seule dès que le joueur a l'objet, dans son inventaire OU
//     dans un sac à dos (sac tenu dans l'inventaire ou porté sur le dos). Si la quête garde l'objet (remise), il est retiré
//     du joueur (inventaire d'abord, puis sacs) et une ligne le dit. Plus besoin d'ouvrir le livre et de cliquer.
//     Exception : les choix exclusifs où l'objet EST le choix (donner la clé des galeries à la PAF, ch1 ; idem ch3) restent
//     un geste volontaire dans le livre : sinon, avoir la clé sur soi suffirait à trahir Kamel.
//  Un joueur à la fois par tick (tous les joueurs passent en 2 s), seulement les tâches ouvertes de son alliance.
var QAUTO = {
  periode: 40,
  // 5EE4 : la clé ouvre la cellule (atheria_kamel_cellule.js) ; 1494 : la caisse se donne à Kamel (atheria_remises_pnj.js) ;
  // 67F7 : payer le péage se fait devant Bacar ; 3347 : la branche cachée de « Le plan » (donner le journal à Kayssi).
  // RÈGLE : toute quête à objets dont le parent n'autorise qu'une seule suite (max_completable_dependents) doit être ici,
  // sinon porter l'objet fait le choix à la place du joueur.
  choix: { '75904C602107C24C': true, '7EF891538C7A0155': true, '5EE4AF7A9B368826': true, '14946FF15EA452ED': true, '67F798064B271A21': true, '3347E7767A4459B5': true },
  // 3. JALONS (contrôle du 11/12) : ces quêtes n'avaient qu'une case à cocher dans le livre, une fois leurs conditions
  //    remplies (10, 20, 30, 40 archives ; 4, 8, 13 lieux ; 1, 5, 10 Puffs ; l'annonce des trois traversées). Elles se
  //    valident maintenant seules dès qu'elles s'ouvrent. La valeur est un tag exigé en plus ('' : aucun) : le chapitre
  //    des métiers s'ouvre quand le joueur a rencontré Mzé Chébani aux Ateliers.
  jalons: {
    '21C649E1838F4A16': '', '649CDF4FC34E8D8B': '', '6A67E27AF214767A': '', '1E61B49C80CEAA90': '',
    '4C21CC3F93C2A292': '', '3BBB6988343BCC0C': '', '09EC281C705CD203': '',
    '381A78573A7CB8D7': '', '4F4D0FCC196D01B4': '', '2BA5D82C7C0DC1C4': '',
    '7D7FA6D4F03CF70E': '', '1DDFC65E144B2080': 'atelier_vu'
  },
  // 4. MATIÈRES (contrôle du 11/12) : fer, bois, poudre, soins, essence, rations, filtres... Ce ne sont pas des objets
  //    de quête : le joueur en a besoin pour vivre. Avant, chaque lingot ramassé partait aussitôt vers la première
  //    quête ouverte qui en demandait (six quêtes demandent du fer, 136 lingots en tout). Maintenant une quête ne prend
  //    ses matières qu'en une seule fois, quand le joueur porte TOUT ce qu'elle demande encore (toutes ses tâches) :
  //    la quête se finit d'un coup, rien ne part au compte-gouttes. Les objets de quête uniques (archives, papiers,
  //    clés...) restent remis dès qu'ils sont ramassés. Mettre false pour revenir à l'ancien réglage.
  courantsEnUneFois: true,
  matieres: {
    'atheria:bidon_essence': true, 'atheria:batterie': true, 'atheria:ration': true, 'atheria:filtre': true,
    'atheria:trousse_soins': true, 'atheria:antifongique': true, 'atheria:echantillon_spore': true,
    'atheria:kit_analyse': true, 'atheria:poisson_seche': true, 'atheria:filet': true,
    // essai du chapitre 4 (21/12) : les 3 plaques de « Ne réveille personne » ne partent qu'ensemble. Remises une à une,
    // tuer un infecté ensuite ne coûtait plus rien (atheria_chapitre4.js).
    'atheria:plaque_station': true
  },
  // objets qui valent aussi pour une tâche « avoir sur soi » : le récit du chapitre 4 dit « 16 fusées ou torches » et
  // « une corde ou 16 échelles », la tâche ne connaissait que les fusées et les cordes. tâche -> objet accepté en plus
  equivalents: { '53570E9E00CFC5CD': 'minecraft:torch', '4C96A074CF82280B': 'minecraft:ladder' },
  // essai du chapitre 5 (21/12) : quêtes dont les objets ne partent que sur place. quête -> [x1, z1, x2, z2]
  // « Remettre la barge en état » : au quai de Grande-Terre, barge comprise. Avant, porter 32 lingots, 4 bidons et une
  // batterie n'importe où sur l'île choisissait la barge à la place du joueur et fermait le kwassa et la pirogue.
  // essai du chapitre final (22/12) : « Fortifier ou préparer l'assaut » se livre au CHM (les deux bâtiments et le parvis).
  // Avant, les 64 planches, 16 lingots et 16 barreaux partaient n'importe où sur l'île, à 2 km de l'hôpital.
  lieux: { '260DEED43C02DC33': [3030, -722, 3150, -659], '08A6475AF12F1C4E': [2856, -1305, 2955, -1180] },
  J: null,
  taches: null,
  jalonsListe: null,
  noms: {}
}

function qautoJ() {
  if (!QAUTO.J) {
    QAUTO.J = {
      SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
      TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
      ItemTask: Java.loadClass('dev.ftb.mods.ftbquests.quest.task.ItemTask'),
      Auto: Java.loadClass('dev.ftb.mods.ftbquests.quest.reward.RewardAutoClaim'),
      P: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
    }
    try { QAUTO.J.SB = Java.loadClass('net.p3pp3rf1y.sophisticatedbackpacks.backpack.wrapper.BackpackWrapper') } catch (e) { QAUTO.J.SB = null }
    try { QAUTO.J.Curios = Java.loadClass('top.theillusivec4.curios.api.CuriosApi') } catch (e) { QAUTO.J.Curios = null }
  }
  return QAUTO.J
}

// tâches « objet » qu'on peut remplir seules (liste refaite si le fichier de quêtes est rechargé)
function qautoTaches() {
  var J = qautoJ(), f = J.SQF.INSTANCE
  if (QAUTO.taches && QAUTO.fichier === f) return QAUTO.taches
  var l = []
  f.collect(J.ItemTask).forEach(t => {
    if (t.isOnlyFromCrafting() || t.isTaskScreenOnly()) return
    var code = String(t.getQuest().getCodeString())
    if (QAUTO.choix[code]) return
    // remises à un PNJ (atheria_remises_pnj.js : choix, achats, livraisons de contrats)
    if (typeof remisesQuetesManuelles === 'function' && remisesQuetesManuelles()[code]) return
    if (t.consumesResources()) {
      // garde-fous : on ne vide jamais seul la bourse du joueur, et une quête répétable ne prend jamais seule ses objets
      // (elle recommencerait sans fin). Une telle quête doit avoir sa livraison dans atheria_remises_pnj.js.
      if (String(t.getItemStack().id) === 'atheria:bon_caf') { console.warn('[Atheria quêtes auto] bons CAF jamais remis seuls : ' + code); return }
      if (t.getQuest().canBeRepeated()) { console.warn('[Atheria quêtes auto] quête répétable sans livraison prévue, objets jamais remis seuls : ' + code); return }
    }
    l.push(t)
  })
  QAUTO.taches = l; QAUTO.fichier = f
  console.info('[Atheria quêtes auto] ' + l.length + ' tâches objet suivies')
  return l
}

// toutes les piles que le joueur porte : inventaire, puis le contenu de ses sacs à dos (inventaire et dos)
// chaque source : { pile, prendre(n) } ; prendre retire n de cette pile
function qautoSources(p) {
  var J = qautoJ(), s = [], sacs = []
  var inv = p.inventory
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (st.isEmpty()) continue
    s.push({ pile: st, prendre: (function (x) { return n => x.shrink(n) })(st) })
    sacs.push(st)
  }
  if (J.Curios) {
    try {
      var c = J.Curios.getCuriosInventory(p)
      if (c.isPresent()) {
        var h = c.get().getEquippedCurios()
        for (var k = 0; k < h.getSlots(); k++) { var cs = h.getStackInSlot(k); if (!cs.isEmpty()) sacs.push(cs) }
      }
    } catch (e) { }
  }
  if (J.SB) sacs.forEach(sac => {
    var id = String(sac.id)
    if (id.indexOf('sophisticatedbackpacks:') != 0 || id.indexOf('backpack') < 0) return
    try {
      var w = J.SB.fromExistingData(sac)
      if (!w.isPresent()) return
      var ih = w.get().getInventoryHandler()
      for (var j = 0; j < ih.getSlots(); j++) {
        var b = ih.getStackInSlot(j)
        if (b.isEmpty()) continue
        s.push({ pile: b, prendre: (function (hh, jj) { return n => hh.extractItem(jj, n, false) })(ih, j) })
      }
    } catch (e) { }
  })
  return s
}

// Revue du prologue (11/12) : le serveur n'a pas les traductions, la ligne affichait « 1 × item.atheria.fiche_quarantaine »
// (et un nom anglais pour les objets des autres mods). Le HUD remplace [[objet:id]] par le nom dans la langue du joueur.
function qautoNom(st) {
  try { if (typeof clarteObjet === 'function') return clarteObjet(st) } catch (e) { }
  try { return '[[objet:' + String(st.id) + ']]' } catch (e) { return 'objet' }
}

function qautoMatiere(t) {
  var id = String(t.getItemStack().id)
  return id.indexOf('atheria:') != 0 || QAUTO.matieres[id] === true
}

// le joueur porte-t-il tout ce que la quête demande encore en matières ? (les objets de quête uniques ne comptent pas)
function qautoLotComplet(td, q, sources) {
  var IT = qautoJ().ItemTask, ok = true
  q.getTasks().forEach(t => {
    if (!ok || !(t instanceof IT) || td.isCompleted(t) || !t.consumesResources() || !qautoMatiere(t)) return
    var manque = Number(t.getMaxProgress()) - Number(td.getProgress(t)), dispo = 0
    sources.forEach(x => { if (!x.pile.isEmpty() && t.test(x.pile)) dispo += x.pile.getCount() })
    if (dispo < manque) ok = false
  })
  return ok
}

// sur le lieu de livraison avec une partie seulement du lot : un rappel, au plus une fois par minute
function qautoLotDire(p, q) {
  var t = Date.now()
  if (t - p.persistentData.getLong('atheria_lot_dit') < 60000 || typeof atheriaHudAction !== 'function') return
  p.persistentData.putLong('atheria_lot_dit', t)
  var titre = ''
  try { titre = String(q.getTitle().getString()).replace(/§./g, '') } catch (e) { }
  atheriaHudAction(p, 'minecraft:bundle', '« ' + titre + ' » : rien ne part tant qu\'une seule personne ne porte pas tout le lot.', 'ambre')
}

function qautoJoueur(p) {
  var J = qautoJ(), td = J.TD.get(p)
  if (!td || td.isLocked()) return
  var sources = null
  qautoTaches().forEach(t => {
    if (td.isCompleted(t)) return
    var q = t.getQuest()
    if (!td.canStartTasks(q)) return
    var lieu = QAUTO.lieux[String(q.getCodeString())]
    if (lieu && (p.x < lieu[0] || p.x > lieu[2] + 1 || p.z < lieu[1] || p.z > lieu[3] + 1)) return
    var max = Number(t.getMaxProgress()), fait = Number(td.getProgress(t)), reste = max - fait
    if (reste <= 0) return
    if (!sources) sources = qautoSources(p)
    var dispo = 0, aussi = QAUTO.equivalents[String(t.getCodeString())]
    sources.forEach(x => { if (!x.pile.isEmpty() && (t.test(x.pile) || (aussi && String(x.pile.id) === aussi))) dispo += x.pile.getCount() })
    if (dispo <= 0) return
    if (t.consumesResources()) {
      if (QAUTO.courantsEnUneFois && qautoMatiere(t) && !qautoLotComplet(td, q, sources)) {
        // essai du chapitre 5 (25/12) : 2 alliés se partagent le lot de la barge, rien ne part au quai et rien ne dit pourquoi
        if (lieu) qautoLotDire(p, q)
        return
      }
      var prendre = Math.min(dispo, reste), pris = 0, nom = ''
      for (var i = 0; i < sources.length && pris < prendre; i++) {
        var x = sources[i]
        if (x.pile.isEmpty() || !t.test(x.pile)) continue
        var n = Math.min(x.pile.getCount(), prendre - pris)
        if (!nom) nom = qautoNom(x.pile)
        x.prendre(n); pris += n
      }
      if (pris > 0) {
        td.addProgress(t, pris)
        var titre = ''
        try { titre = String(q.getTitle().getString()).replace(/§./g, '') } catch (e) { }
        if (typeof atheriaHudAction === 'function') atheriaHudAction(p, 'minecraft:bundle', 'Remis pour « ' + titre + ' » : ' + pris + ' × ' + nom + (pris < reste ? ' (encore ' + (reste - pris) + ')' : '') + '.', 'vert')
      }
    } else if (Math.min(dispo, max) > fait) {
      td.setProgress(t, Math.min(dispo, max))
    }
  })
}

// jalons : la case à cocher se coche seule dès que la quête est ouverte (et que le tag exigé est là)
function qautoJalons(p) {
  var J = qautoJ(), f = J.SQF.INSTANCE, td = J.TD.get(p)
  if (!td || td.isLocked()) return
  if (!QAUTO.jalonsListe || QAUTO.jalonsFichier !== f) {
    QAUTO.jalonsListe = []
    Object.keys(QAUTO.jalons).forEach(id => {
      var q = f.getQuest(J.P.parseCodeString(id))
      if (q) QAUTO.jalonsListe.push([q, QAUTO.jalons[id]]); else console.error('[Atheria quêtes auto] jalon introuvable : ' + id)
    })
    QAUTO.jalonsFichier = f
  }
  QAUTO.jalonsListe.forEach(j => {
    var q = j[0]
    if (td.isCompleted(q) || !td.canStartTasks(q)) return
    if (j[1] && !p.tags.contains(j[1])) return
    q.getTasks().forEach(t => { if (!td.isCompleted(t)) td.setProgress(t, t.getMaxProgress()) })
  })
}

// récompenses de quêtes finies jamais réclamées (avant le passage en automatique), sauf celles réglées « désactivé »
function qautoReclamer(p) {
  var J = qautoJ(), td = J.TD.get(p)
  if (!td || td.isLocked()) return
  var uuid = p.getUuid(), n = 0
  J.SQF.INSTANCE.getAllChapters().forEach(ch => ch.getQuests().forEach(q => {
    if (!td.isCompleted(q) || !td.hasUnclaimedRewards(uuid, q)) return
    q.getRewards().forEach(r => {
      if (td.isRewardClaimed(uuid, r) || r.getAutoClaimType() == J.Auto.DISABLED) return
      td.claimReward(p, r, true); n++
    })
  }))
  if (n) console.info('[Atheria quêtes auto] ' + p.username + ' : ' + n + ' récompense(s) en attente réclamée(s)')
}

ServerEvents.tick(event => {
  var server = event.server, pl = server.players
  if (pl.isEmpty()) return
  var t = server.tickCount % QAUTO.periode
  for (var i = 0; i < pl.size(); i++) {
    if (i % QAUTO.periode != t) continue
    var p = pl.get(i)
    if (p.isSpectator() || p.persistentData.contains('atheria_tournoi_sac')) continue   // sac du tournoi mis de côté : on attend qu'il soit rendu
    try { qautoJoueur(p) } catch (e) { console.error('[Atheria quêtes auto] ' + p.username + ' : ' + e) }
    try { qautoJalons(p) } catch (e) { console.error('[Atheria quêtes auto] jalons ' + p.username + ' : ' + e) }
    if (server.tickCount % 600 == t) try { qautoReclamer(p) } catch (e) { console.error('[Atheria quêtes auto] récompenses ' + p.username + ' : ' + e) }
  }
})

PlayerEvents.loggedIn(event => {
  var p = event.player, nom = String(p.username), server = p.server
  server.scheduleInTicks(100, () => {
    var q = server.getPlayerList().getPlayerByName(nom)
    if (q) try { qautoReclamer(q) } catch (e) { console.error('[Atheria quêtes auto] récompenses ' + nom + ' : ' + e) }
  })
})
