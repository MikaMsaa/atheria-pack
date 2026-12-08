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
  choix: { '75904C602107C24C': true, '7EF891538C7A0155': true, '5EE4AF7A9B368826': true, '14946FF15EA452ED': true },   // 5EE4 : la clé ouvre la cellule (atheria_kamel_cellule.js) ; 1494 : la caisse se donne à Kamel (atheria_remises_pnj.js)
  J: null,
  taches: null,
  noms: {}
}

function qautoJ() {
  if (!QAUTO.J) {
    QAUTO.J = {
      SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
      TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
      ItemTask: Java.loadClass('dev.ftb.mods.ftbquests.quest.task.ItemTask'),
      Auto: Java.loadClass('dev.ftb.mods.ftbquests.quest.reward.RewardAutoClaim')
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
    if (QAUTO.choix[String(t.getQuest().getCodeString())]) return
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

function qautoNom(st) {
  try { return String(st.getHoverName().getString()) } catch (e) { return String(st.id) }
}

function qautoJoueur(p) {
  var J = qautoJ(), td = J.TD.get(p)
  if (!td || td.isLocked()) return
  var sources = null
  qautoTaches().forEach(t => {
    if (td.isCompleted(t)) return
    var q = t.getQuest()
    if (!td.canStartTasks(q)) return
    var max = Number(t.getMaxProgress()), fait = Number(td.getProgress(t)), reste = max - fait
    if (reste <= 0) return
    if (!sources) sources = qautoSources(p)
    var dispo = 0
    sources.forEach(x => { if (!x.pile.isEmpty() && t.test(x.pile)) dispo += x.pile.getCount() })
    if (dispo <= 0) return
    if (t.consumesResources()) {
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
    if (p.isSpectator()) continue
    try { qautoJoueur(p) } catch (e) { console.error('[Atheria quêtes auto] ' + p.username + ' : ' + e) }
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
