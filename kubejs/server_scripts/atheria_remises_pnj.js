// Atheria - remises en main propre (relecture de cohérence du prologue au chapitre 2, Mika 6/12 : « fais très attention
// à ça ... ça doit être parfait »). Certaines étapes disent « livre à Kamel », « donne la clé à Kayssi », « préviens
// Kamel » : depuis la remise automatique (atheria_quetes_auto.js), la caisse de médicaments partait dès qu'on la
// ramassait dans l'entrepôt, sans revoir Kamel, et les deux choix du chapitre 1 se cochaient dans le livre, loin de tout.
// Ici, c'est le PNJ qui reçoit : un tag dit au dialogue que la remise est possible (étape ouverte, objet sur soi ou dans
// un sac, choix pas encore fait) et la réplique lance /atheria_remise, qui revérifie tout, prend l'objet et valide la
// tâche. Les tâches concernées ne se remettent plus seules (QAUTO.choix).
// [tag lu par le dialogue, quête, tâche, objet ou null, tags qui ferment la remise]
var REMISES = {
  liste: [
    ['r_caisse_kamel', '14946FF15EA452ED', '31F9C96D127AC985', 'atheria:caisse_medocs', []],
    ['r_cle_kayssi', '75904C602107C24C', '0EC6', 'atheria:cle_galeries', ['choix_ch1_paf', 'choix_ch1_passeurs']],
    ['r_prevenir_kamel', '241F0E35768EBFE6', '733D21DB13693196', null, ['choix_ch1_paf', 'choix_ch1_passeurs']],
    // Revue du chapitre 2 (12/12) : « Un peu de temps » dit « donner une dose d'antifongique à Kamel », mais la dose
    // partait de l'inventaire dès qu'on la ramassait, n'importe où, et Kamel avait déjà disparu. C'est lui qui la reçoit,
    // au col, tant qu'il y est (tag kamel_parti : atheria_kamel_col.js).
    ['r_antifongique_kamel', '6D2175E423E205B2', '1ACCD454FE56AC5A', 'atheria:antifongique', ['kamel_parti']],
    // Essai du chapitre 4 (21/12). « La fille aux racines » : le carnet de survivant partait tout seul dès que l'étape
    // s'ouvrait, puis Hajar ne trouvait plus de carnet où dessiner (ou l'inverse si on lui parlait d'abord) : dans les deux
    // sens la suite restait fermée. C'est Hajar qui prend le carnet et rend le sien (hajar.json).
    ['r_carnet_hajar', '285F52D5CAB0AF0B', '46DD647011220E1E', 'atheria:carnet_survivant', []],
    // « À qui confier Hajar ? » : le choix se cochait dans le livre, loin d'elle. Il se fait devant elle : l'étape, puis
    // l'une des 4 suites (une seule possible pour l'alliance, max_completable_dependents).
    ['r_hajar_decider', '3F2732E6F1341840', '65B5C14D9B34B24D', null, []],
    ['r_hajar_goblini', '73819ABC084FE688', '5D16286DA6DD2DCF', null, ['choix_hajar_enfants', 'choix_hajar_paf', 'choix_hajar_fuite']],
    ['r_hajar_enfants', '43DD52F72F246C26', '7F8F162AE60FEFB3', null, ['choix_hajar_goblini', 'choix_hajar_paf', 'choix_hajar_fuite']],
    ['r_hajar_paf', '706A4445534DC455', '768694F0706B5C83', null, ['choix_hajar_goblini', 'choix_hajar_enfants', 'choix_hajar_fuite']],
    ['r_hajar_fuite', '681401614C468910', '1EBB593BD6290378', null, ['choix_hajar_goblini', 'choix_hajar_enfants', 'choix_hajar_paf']]
  ],
  // Remises de plusieurs objets ou de plusieurs exemplaires (contrôle du 11/12, suite du même travail du chapitre 2 au 5) :
  // les trois choix où l'objet EST le choix et que la remise automatique faisait à la place du joueur.
  //  - « Payer et passer » (péage de Bacar) : 24 munitions sur soi suffisaient à payer dès la fin du dialogue, ce qui
  //    fermait « Attaquer le barrage » et « Contourner par la forêt » sans que le joueur ait rien choisi ;
  //  - « Le plan » (Skipoutchou) et sa branche cachée « le journal à Kayssi » : la branche cachée n'était pas protégée,
  //    un joueur de la PAF qui portait le journal, le dossier et le kit trahissait les Goblini sans le savoir.
  // [tag lu par le dialogue, quête, [[tâche, objet pris (true) ou seulement montré (false)]], tags exigés, tags qui ferment]
  groupes: [
    ['r_payer_peage', '67F798064B271A21', [['71C0BA8F953AA964', true]], [], ['peage_franchi']],
    ['r_plan_skip', '7EF891538C7A0155', [['5990632078F233A9', false], ['5113AE3B6A41E7B5', true], ['573C6A4BE879999F', true]], [], ['traitre_goblini']],
    ['r_journal_kayssi', '3347E7767A4459B5', [['55B69A9C9E337EE9', true], ['6FC3657BBE4CBC19', false], ['50911D799DA4DD1A', true]], ['choix_ch1_paf'], ['confiance_goblini']],
    // achats payés en bons CAF : la remise automatique vidait la bourse du joueur (les 50 premiers bons partaient dans la
    // « formation » d'Eniy, puis 5 bons à chaque fois dans les infos de Bacar, quête répétable) ; et les cinq objets rares
    // d'Eniy (diamant, pomme dorée, stimpack...) étaient pris un par un dès qu'ils étaient ramassés.
    ['r_formation_eniy', '1DCE6688692A4CA1', [['*', true]], [], []],
    ['r_stocks_eniy', '34BC9253A676741C', [['*', true]], [], []],
    ['r_infos_bacar', '2828D1DFBBCE36E2', [['*', true]], ['peage_paye'], []],
    // Essai du chapitre 3 (20/12) : l'attelle, la trousse et l'antifongique de Routouba, puis les 2 morphines de
    // Skipoutchou, partaient toutes seules de l'inventaire, n'importe où, sans jamais voir le blessé ni le chef.
    ['r_soigner_routouba', '6F78FABA9ECBE203', [['*', true]], [], []],
    ['r_soins_skip', '74E97CF7DD469DB3', [['*', true]], [], []],
    // Essai du chapitre 5 (21/12) : « La pirogue du Sud » dit « convaincre Ichame avec 16 poissons séchés et 2 filets »,
    // mais le lot partait tout seul, n'importe où, et fermait la barge et le kwassa. C'est Ichame qui reçoit, au ponton.
    ['r_pirogue_ichame', '699EF5DA33366EE8', [['*', true]], [], []]
  ],
  // LIVRAISONS (contrôle du 11/12) : contrats et commandes répétables qui demandent des matières (pierre, fer, bois,
  // pommes de terre, poisson, essence, échantillons, colis...). La remise automatique les prenait dans l'inventaire dès
  // que le compte y était, sans fin puisque ces quêtes se répètent : l'essence des véhicules partait en bons CAF, et un
  // colis d'Eniy rapportait ses 15 bons devant l'étal même, sans faire le trajet. Maintenant on livre à quelqu'un :
  // le tag l_<pnj> dit au dialogue qu'une livraison complète est prête, la réplique lance /atheria_remise livrer_<pnj>.
  // pnj -> [nom affiché, lieu affiché, quêtes]
  livraisons: {
    rayek: ['le brigadier Rayek', 'à la porte du district de Longoni', ['546495', '169246']],
    // Revue du chapitre 2 (12/12) : « Main character ? » (64 rondins, 32 lingots, 16 poudres pour la défense du Refuge)
    // partait toute seule de l'inventaire, n'importe où. C'est Zaida qui reçoit, au Refuge (787E9E, voir REMISES.melees).
    zaida: ['Zaida', 'au Refuge de Coconi', ['72FB21', '338395', '737E75', '6BB048', '787E9E']],
    skipoutchou: ['Skipoutchou', 'au camp des Goblini', ['6528AA', '3C40C3', '3B1225', '2FAA78']],
    ichame: ['Ichame', 'au ponton des Pêcheurs du Sud', ['4C75AB', '4B521F']],
    foundi: ['le Foundi Flat', 'à la station des veilleurs', ['71F750']],
    bacar: ['Bacar B.', 'au péage de la RN1', ['21A3B8']],
    eniy: ['Eniy', 'à son étal de Longoni', ['08AB34']],
    // Revue du chapitre 1 (11/12) : la « Corvée de citoyenneté » (32 pierres taillées, 16 lingots de fer) partait toute
    // seule de l'inventaire, n'importe où, alors que le repère envoyait à un « chantier » au-dessus de l'eau du port.
    // C'est Mzé Chébani qui l'explique et qui reçoit les matériaux, aux Ateliers.
    mze: ['Mzé Chébani', 'aux Ateliers de Longoni', ['06C416']]
  },
  // livraisons mêlées à une autre tâche (la lune de sang de « Main character ? ») : on livre sans attendre l'autre tâche
  melees: { '787E9EDF134DE7C1': true },
  // étapes dont un dialogue doit savoir qu'elles sont en cours : [tag porté tant que la quête est ouverte et pas finie, quête]
  ouvertes: [
    ['q_corvee', '06C4167A8B705FE2'],
    ['q_dossier_caf', '2ED5CAB404CB326D'],
    // Kayssi ne fait sa proposition qu'une fois l'étape « Choix exclusif » ouverte (caisse livrée et archives réunies) :
    // avant, elle la faisait dès la rencontre avec Kamel, et l'étape se validait toute seule plus tard, sans la voir.
    ['q_kayssi_convoque', '39FBED3BC64098C7'],
    // chapitre 5 : Kayssi ne réclame les cassettes qu'une fois le bureau de Pax fouillé (étape « Kayssi » ouverte). Avant,
    // elle les prenait dès le coffre-fort ouvert : le joueur choisissait sans avoir lu le journal de Pax.
    ['q_kayssi_bandes', '6BCD1A8EB604DCF6'],
    // chapitre 3 : Routouba et Skipoutchou disent ce qu'ils attendent tant que l'étape est ouverte
    ['q_brassard', '6F78FABA9ECBE203'],
    ['q_prix_soins', '74E97CF7DD469DB3'],
    // le terminal du labo 7 reste éteint tant que les 3 relais ne sont pas faits (il donnait le dossier dès l'acte III)
    ['q_labo7', '493426E2E8FDAC97'],
    // Skipoutchou ne recrute qu'une fois la preuve du labo 7 en main (elle recrutait dès l'acte III, avant les relais)
    ['q_skip_ouverte', '7C08E676813C9413'],
    // essai du 25/12 : morphines livrées mais dossier, journal ou kit pas sur lui, Skipoutchou lançait une blague au lieu de dire quoi ramener
    ['q_plan_ouvert', '7EF891538C7A0155'],
    // chapitre 4 : Hajar ne parle du carnet qu'une fois l'étape ouverte (elle le prenait dès l'ouverture du chapitre,
    // avant le Foundi), et le Foundi explique l'épreuve tant qu'elle est ouverte
    ['q_hajar_ouverte', '285F52D5CAB0AF0B'],
    ['q_souffle_ouverte', '6D412DF7F17040DB'],
    // chapitre 5 : Ichame donne le prix de la pirogue tant que cette voie est ouverte
    ['q_pirogue_ouverte', '699EF5DA33366EE8']
  ],
  // Dossier CAF (revue du chapitre 1) : les quatre papiers se remettent au Brigadier Rayek, un par un ou tous ensemble
  // (/atheria_remise dossier_caf). Avant, chaque papier disparaissait de l'inventaire dès qu'il était ramassé, et les
  // répliques de Rayek citées par la quête ne se jouaient jamais.
  dossier: { quete: '2ED5CAB404CB326D', pret: 'r_dossier_caf', complet: 'r_dossier_caf_complet',
    noms: { 'atheria:fiche_quarantaine': 'la fiche de quarantaine signée', 'atheria:photo_identite': 'la photo d\'identité', 'atheria:justificatif': 'le justificatif de domicile', 'atheria:rib': 'le RIB' } },
  rappel: {},   // joueur:pnj -> tick du dernier rappel à l'écran
  // achats chez un PNJ que le récit impose : [tag lu par le dialogue, quête, tâche, objet] ; tag tant que l'étape attend
  // l'objet et que le joueur ne l'a pas. La copie de la cassette « version Eniy » (archive 6) s'achète 10 bons chez Eniy :
  // elle traînait gratuitement dans un coffre de son stand.
  achats: [
    ['r_archive6_eniy', '268A32CB5BC72FD1', '1845AEABEFFAC34D', 'atheria:archive_06']
  ],
  // objets retirés d'un coffre précis à l'ouverture : [x, y, z, objet]
  retraits: [
    [2522, 64, -3115, 'atheria:archive_06'],
    [2556, 70, -3067, 'atheria:archive_02']   // la liste vient du panneau des exécutions (atheria_panneau_executions.js)
  ],
  J: null
}

function remisesJ() {
  if (!REMISES.J) REMISES.J = {
    F: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    P: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
  }
  return REMISES.J
}

// identifiant complet de la tâche (la liste peut donner un début, résolu une fois dans la quête)
function remiseTache(r) {
  var J = remisesJ(), f = J.F.INSTANCE
  if (r[2].length == 16) return f.getTask(J.P.parseCodeString(r[2]))
  var q = f.getQuest(J.P.parseCodeString(r[1])), t = null
  if (q) q.getTasks().forEach(x => { if (String(x.getCodeString()).indexOf(r[2]) == 0) t = x })
  if (t) r[2] = String(t.getCodeString())
  return t
}

// Essai à plusieurs du chapitre 4 (25/12) : deux alliés choisissent chacun un sort pour Hajar dans la même seconde. La
// voie « Goblini » (ou « fuite ») attend encore sa tâche d'étape une seconde après le choix : sa quête n'est pas finie,
// le livre ne ferme rien, et le second choix passait puis l'emportait. Une voie voisine déjà cochée par l'alliance
// ferme les autres tout de suite : le premier choix gagne.
function remiseVoisineFaite(p, r) {
  if (r[4].length < 2) return false
  var td = remisesJ().TD.get(p)
  if (!td) return false
  return REMISES.liste.some(x => {
    if (x === r || x[4].length < 2 || !x[4].some(t => r[4].indexOf(t) >= 0)) return false
    var t = remiseTache(x)
    return !!t && td.isCompleted(t)
  })
}

// le choix exclusif qui vient d'être fait devant un PNJ : chaque allié en ligne lit qui a décidé, et quoi
function remiseAnnoncer(p, r) {
  try {
    if (r[4].length < 2 || typeof EQUIPE === 'undefined') return
    var choix = null, a = atheriaEquipeDe(p)
    EQUIPE.livre.forEach(l => l[1].forEach(v => { if (v[0] == r[1] && v[1]) choix = v[1] }))
    if (!a || !choix || !EQUIPE.noms[choix]) return
    p.server.players.forEach(q => {
      if (String(q.uuid) == String(p.uuid)) return
      var b = atheriaEquipeDe(q)
      if (b && b.id == a.id) atheriaEquipeDire(q, p.username + ' a décidé pour l\'alliance : ' + EQUIPE.noms[choix] + '.')
    })
  } catch (e) { console.error('[Atheria remise] annonce : ' + e) }
}

function remisePossible(p, r) {
  for (var i = 0; i < r[4].length; i++) if (p.tags.contains(r[4][i])) return false
  if (remiseVoisineFaite(p, r)) return false
  var t = remiseTache(r)
  if (!t) return false
  var td = remisesJ().TD.get(p)
  if (!td || !td.canStartTasks(t.getQuest()) || td.isCompleted(t)) return false
  return !r[3] || pitieCompte(p, r[3]) > 0
}

// remise à plusieurs objets : ce qu'il reste à donner pour chaque tâche encore ouverte, ou null si la remise est fermée
// ou si un objet manque. Les objets sont reconnus par la tâche elle-même (munitions de tout calibre pour le péage).
function remiseGroupeReste(p, g) {
  var i
  for (i = 0; i < g[3].length; i++) if (!p.tags.contains(g[3][i])) return null
  for (i = 0; i < g[4].length; i++) if (p.tags.contains(g[4][i])) return null
  var J = remisesJ(), f = J.F.INSTANCE, td = J.TD.get(p)
  var q = f.getQuest(J.P.parseCodeString(g[1]))
  if (!q || !td || td.isLocked() || td.isCompleted(q) || !td.canStartTasks(q)) return null
  var sources = qautoSources(p), reste = [], ok = true, liste = g[2]
  if (liste.length == 1 && liste[0][0] == '*') {
    // toutes les tâches de la quête ; une tâche qui n'est pas un objet (étape exigée) doit déjà être faite
    liste = []
    q.getTasks().forEach(t => {
      if (t instanceof qautoJ().ItemTask) liste.push([String(t.getCodeString()), g[2][0][1]])
      else if (!td.isCompleted(t)) ok = false
    })
  }
  liste.forEach(x => {
    var t = f.getTask(J.P.parseCodeString(x[0]))
    if (!t) { ok = false; return }
    if (td.isCompleted(t)) return
    var manque = Number(t.getMaxProgress()) - Number(td.getProgress(t)), dispo = 0
    sources.forEach(s => { if (!s.pile.isEmpty() && t.test(s.pile)) dispo += s.pile.getCount() })
    if (dispo < manque) { ok = false; return }
    reste.push({ tache: t, code: x[0], manque: manque, pris: x[1] })
  })
  return ok ? { reste: reste, sources: sources } : null
}

// ---------- livraisons ----------
// quêtes d'une livraison, trouvées une fois par le début de leur identifiant (refait si le fichier de quêtes est rechargé)
function remisesLivraisons() {
  var J = remisesJ(), f = J.F.INSTANCE
  if (REMISES.livQ && REMISES.livF === f) return REMISES.livQ
  var parDebut = {}, r = {}
  f.getAllChapters().forEach(ch => ch.getQuests().forEach(q => { parDebut[String(q.getCodeString()).substring(0, 6)] = q }))
  Object.keys(REMISES.livraisons).forEach(k => {
    r[k] = []
    REMISES.livraisons[k][2].forEach(d => { if (parDebut[d]) r[k].push(parDebut[d]); else console.error('[Atheria remise] livraison : quête ' + d + ' introuvable') })
  })
  REMISES.livQ = r; REMISES.livF = f
  return r
}

// identifiants (16 caractères) de toutes les quêtes remises à un PNJ : atheria_quetes_auto.js ne les remet plus seul
function remisesQuetesManuelles() {
  if (REMISES.manuelles && REMISES.manuellesF === remisesJ().F.INSTANCE) return REMISES.manuelles
  var m = {}, l = remisesLivraisons()
  Object.keys(l).forEach(k => l[k].forEach(q => { m[String(q.getCodeString())] = true }))
  REMISES.groupes.forEach(g => { m[g[1]] = true })
  REMISES.liste.forEach(r => { m[r[1]] = true })
  m[REMISES.dossier.quete] = true
  REMISES.manuelles = m; REMISES.manuellesF = remisesJ().F.INSTANCE
  return m
}

// Contrats répétables livrés à un PNJ : le bouton « Valider » du carnet les prenait de n'importe où (banc 25/12 : un colis
// gratuit d'Eniy validé devant son étal, 15 bons sans le trajet) et gardait un 2e lot sans le payer. « task_screen_only »
// ferme ce bouton ; la livraison au PNJ, elle, remplit la tâche comme avant. Posé au démarrage, juste après la lecture des
// quêtes (ServerEvents.loaded passe avant) : le carnet des joueurs reçoit ce réglage à leur connexion.
NativeEvents.onEvent(Java.loadClass('net.neoforged.bus.api.EventPriority').LOWEST, 'net.neoforged.neoforge.event.server.ServerStartedEvent', event => {
  try {
    var m = remisesQuetesManuelles(), acces = event.server.registryAccess(), n = 0
    var Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
    remisesJ().F.INSTANCE.collect(qautoJ().ItemTask).forEach(t => {
      if (!t.consumesResources() || !t.getQuest().canBeRepeated() || !m[String(t.getQuest().getCodeString())]) return
      var nbt = new Tag()
      t.writeData(nbt, acces)
      nbt.putBoolean('task_screen_only', true)
      t.readData(nbt, acces)
      n++
    })
    console.info('[Atheria remise] ' + n + ' tâches de contrats remises seulement aux PNJ')
  } catch (e) { console.error('[Atheria remise] contrats remis seulement aux PNJ : ' + e) }
})

// ce que la quête attend encore, si le joueur porte TOUT ce qui manque (sinon null) ; les tâches sans objet doivent être faites
function remiseLivraisonReste(p, td, q, sources) {
  if (td.isCompleted(q) || !td.canStartTasks(q)) return null
  var IT = qautoJ().ItemTask, reste = [], ok = true
  q.getTasks().forEach(t => {
    if (!ok || td.isCompleted(t)) return
    if (!(t instanceof IT)) { if (!REMISES.melees[String(q.getCodeString())]) ok = false; return }
    var manque = Number(t.getMaxProgress()) - Number(td.getProgress(t)), dispo = 0
    sources.forEach(s => { if (!s.pile.isEmpty() && t.test(s.pile)) dispo += s.pile.getCount() })
    if (dispo < manque) { ok = false; return }
    reste.push({ tache: t, manque: manque })
  })
  return ok && reste.length ? reste : null
}

function remiseTitre(q) {
  try { return String(q.getTitle().getString()).replace(/§./g, '') } catch (e) { return '' }
}

function remiseLivrer(p, k) {
  var td = remisesJ().TD.get(p), n = 0
  if (!td || td.isLocked()) return 0
  remisesLivraisons()[k].forEach(q => {
    var sources = qautoSources(p), reste = remiseLivraisonReste(p, td, q, sources)
    if (!reste) return
    reste.forEach(x => {
      var pris = 0
      if (x.tache.consumesResources()) {
        for (var i = 0; i < sources.length && pris < x.manque; i++) {
          var s = sources[i]
          if (s.pile.isEmpty() || !x.tache.test(s.pile)) continue
          var c = Math.min(s.pile.getCount(), x.manque - pris)
          s.prendre(c); pris += c
        }
      } else pris = x.manque
      if (pris > 0) td.addProgress(x.tache, pris)
    })
    n++
    if (typeof atheriaHudAction === 'function') atheriaHudAction(p, 'minecraft:bundle', 'Livré : « ' + remiseTitre(q) + ' ».', 'vert')
    console.info('[Atheria remise] ' + p.username + ' livre ' + String(q.getCodeString()) + ' à ' + k)
  })
  p.tags.remove('l_' + k)
  return n
}

// rappel à l'écran quand une remise devient possible (une fois par quart d'heure et par PNJ)
function remiseRappel(p, cle, texte) {
  var t = p.server.tickCount, c = p.username + ':' + cle
  if (REMISES.rappel[c] && t - REMISES.rappel[c] < 18000) return
  REMISES.rappel[c] = t
  if (typeof atheriaHudAction === 'function') atheriaHudAction(p, 'minecraft:bundle', texte, 'vert')
}

// ---------- dossier CAF ----------
// où en est le dossier : papiers encore attendus que le joueur porte (sur_soi) ou n'a pas (manque) ; null si l'étape est fermée
function remiseDossierEtat(p) {
  var J = remisesJ(), f = J.F.INSTANCE, td = J.TD.get(p), D = REMISES.dossier
  var q = f.getQuest(J.P.parseCodeString(D.quete))
  if (!q || !td || td.isLocked() || td.isCompleted(q) || !td.canStartTasks(q)) return null
  var sources = qautoSources(p), r = { sur_soi: [], manque: [], sources: sources }
  q.getTasks().forEach(t => {
    if (td.isCompleted(t) || !(t instanceof qautoJ().ItemTask)) return
    var s = null
    sources.forEach(x => { if (!s && !x.pile.isEmpty() && t.test(x.pile)) s = x })
    if (s) r.sur_soi.push({ tache: t, source: s, id: String(s.pile.id) })
    else {
      var id = ''
      Object.keys(D.noms).forEach(k => { try { if (!id && t.test(Item.of(k))) id = k } catch (e) { } })
      r.manque.push(id)
    }
  })
  return r
}

// Rayek prend les papiers que le joueur porte ; renvoie 2 si le dossier est complet, 1 si des papiers ont été pris, 0 sinon
function remiseDossier(p) {
  var D = REMISES.dossier, etat = remiseDossierEtat(p)
  if (!etat) return 0
  var J = remisesJ(), td = J.TD.get(p), pris = []
  etat.sur_soi.forEach(x => {
    x.source.prendre(1)
    td.addProgress(x.tache, 1)
    pris.push(D.noms[x.id] || x.id)
  })
  p.tags.remove(D.pret)
  p.tags.remove(D.complet)
  if (etat.manque.length == 0 && pris.length > 0) {
    console.info('[Atheria remise] ' + p.username + ' : dossier CAF complet')
    return 2
  }
  var manque = etat.manque.map(id => D.noms[id] || 'un papier')
  // la ligne passe 8 s plus tard : envoyée tout de suite, elle s'affichait derrière le dialogue de Rayek (vrai jeu, 11/12)
  var texteManque = (pris.length ? 'Remis à Rayek : ' + pris.join(', ') + '. ' : '') + 'Il manque encore : ' + manque.join(', ') + '.'
  var nomJ = '' + p.username
  p.server.scheduleInTicks(160, () => {
    var j = p.server.getPlayerList().getPlayerByName(nomJ)
    if (j && typeof atheriaHudAction === 'function') atheriaHudAction(j, 'minecraft:paper', texteManque, 'ambre')
  })
  console.info('[Atheria remise] ' + p.username + ' : dossier CAF, ' + pris.length + ' papier(s) remis, ' + manque.length + ' manquant(s)')
  return pris.length ? 1 : 0
}

PlayerEvents.tick(event => {
  var p = event.player
  if (p.tickCount % 40 != 31) return
  REMISES.liste.forEach(r => {
    var ok = false
    try { ok = remisePossible(p, r) } catch (e) { }
    var a = p.tags.contains(r[0])
    if (ok && !a) p.tags.add(r[0])
    if (!ok && a) p.tags.remove(r[0])
  })
  REMISES.groupes.forEach(g => {
    var ok = false
    try { ok = remiseGroupeReste(p, g) != null } catch (e) { }
    var a = p.tags.contains(g[0])
    if (ok && !a) p.tags.add(g[0])
    if (!ok && a) p.tags.remove(g[0])
  })
  try {
    var td = remisesJ().TD.get(p), liv = remisesLivraisons(), sources = null
    if (td && !td.isLocked()) Object.keys(liv).forEach(k => {
      var pret = null
      liv[k].forEach(q => {
        if (pret || td.isCompleted(q) || !td.canStartTasks(q)) return
        if (!sources) sources = qautoSources(p)
        if (remiseLivraisonReste(p, td, q, sources)) pret = q
      })
      var tag = 'l_' + k, a = p.tags.contains(tag)
      if (pret && !a) {
        p.tags.add(tag)
        remiseRappel(p, k, 'Tu as de quoi livrer « ' + remiseTitre(pret) + ' ». Va voir ' + REMISES.livraisons[k][0] + ', ' + REMISES.livraisons[k][1] + '.')
      }
      if (!pret && a) p.tags.remove(tag)
    })
  } catch (e) { console.error('[Atheria remise] livraisons ' + p.username + ' : ' + e) }
  try {
    var J2 = remisesJ(), f2 = J2.F.INSTANCE, td2 = J2.TD.get(p)
    REMISES.ouvertes.forEach(o => {
      var q = f2.getQuest(J2.P.parseCodeString(o[1]))
      var ok = !!q && !!td2 && !td2.isLocked() && !td2.isCompleted(q) && td2.canStartTasks(q)
      var a = p.tags.contains(o[0])
      if (ok && !a) p.tags.add(o[0])
      if (!ok && a) p.tags.remove(o[0])
    })
    var etatD = remiseDossierEtat(p), pret = !!etatD && etatD.sur_soi.length > 0, aD = p.tags.contains(REMISES.dossier.pret)
    if (pret && !aD) p.tags.add(REMISES.dossier.pret)
    if (!pret && aD) p.tags.remove(REMISES.dossier.pret)
    // tout ce qui manque est sur lui : le dialogue de Rayek propose alors « dossier complet » (tag lu avant la remise,
    // pour que la réplique « Dossier validé » ne dépende pas de l'ordre des commandes du dialogue)
    var complet = pret && etatD.manque.length == 0, aC = p.tags.contains(REMISES.dossier.complet)
    if (complet && !aC) p.tags.add(REMISES.dossier.complet)
    if (!complet && aC) p.tags.remove(REMISES.dossier.complet)
    // tous les papiers qui manquent sont sur lui : un rappel, une fois par quart d'heure
    if (etatD && etatD.sur_soi.length > 0 && etatD.manque.length == 0) remiseRappel(p, 'dossier', 'Ton dossier CAF est complet. Porte-le au Brigadier Rayek, à la porte du district.')
  } catch (e) { console.error('[Atheria remise] étapes ouvertes ' + p.username + ' : ' + e) }
  REMISES.achats.forEach(r => {
    var ok = false
    try { ok = remisePossible(p, [r[0], r[1], r[2], null, []]) && pitieCompte(p, r[3]) == 0 } catch (e) { }
    var a = p.tags.contains(r[0])
    if (ok && !a) p.tags.add(r[0])
    if (!ok && a) p.tags.remove(r[0])
  })
})

PlayerEvents.chestOpened(event => {
  var b = null
  try { var i = event.getInventory().getInfo().getInfoPos(); b = [Number(i.getX()), Number(i.getY()), Number(i.getZ())] } catch (e) { }
  if (!b) return
  REMISES.retraits.forEach(r => {
    if (b[0] != r[0] || b[1] != r[1] || b[2] != r[2]) return
    var inv = event.getInventory()
    for (var k = 0; k < inv.getContainerSize(); k++) if (String(inv.getItem(k).id) === r[3]) inv.removeItemNoUpdate(k)
    inv.setChanged()
  })
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arguments } = event
  var racine = Commands.literal('atheria_remise').requires(s => s.hasPermission(2))
  REMISES.liste.forEach(r => {
    racine.then(Commands.literal(r[0]).then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
      var p = Arguments.PLAYER.getResult(ctx, 'joueur')
      p.tags.remove('remise_refusee')
      if (!remisePossible(p, r)) {
        // Essai à plusieurs (19/12) : deux alliés font les deux choix contraires au même instant, chacun devant son PNJ.
        // Le premier gagne ; le second, dont le dialogue était déjà ouvert, entendait le PNJ répondre comme si c'était fait.
        // Le tag envoie son dialogue vers la réplique « trop tard » (noeuds cle_suite et prevenir_suite).
        try {
          var t0 = remiseTache(r), td0 = remisesJ().TD.get(p)
          if (r[4].length > 1 && t0 && td0 && (!td0.canStartTasks(t0.getQuest()) || remiseVoisineFaite(p, r))) p.tags.add('remise_refusee')
        } catch (e) { }
        return 0
      }
      if (r[3]) {
        var pris = false
        qautoSources(p).forEach(s => { if (!pris && String(s.pile.id) === r[3]) { s.prendre(1); pris = true } })
        if (!pris) return 0
      }
      p.tags.remove(r[0])
      p.server.runCommandSilent('ftbquests change_progress ' + p.username + ' complete ' + r[2])
      console.info('[Atheria remise] ' + p.username + ' : ' + r[0])
      remiseAnnoncer(p, r)
      return 1
    })))
  })
  REMISES.groupes.forEach(g => {
    racine.then(Commands.literal(g[0]).then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
      var p = Arguments.PLAYER.getResult(ctx, 'joueur')
      // refusée (un allié vient de fermer cette voie, ou l'étape est déjà faite) : le dialogue le lit et le dit
      p.tags.remove('remise_refusee')
      var etat = remiseGroupeReste(p, g)
      if (!etat) { p.tags.add('remise_refusee'); return 0 }
      etat.reste.forEach(x => {
        if (!x.pris) return
        var pris = 0
        for (var i = 0; i < etat.sources.length && pris < x.manque; i++) {
          var s = etat.sources[i]
          if (s.pile.isEmpty() || !x.tache.test(s.pile)) continue
          var n = Math.min(s.pile.getCount(), x.manque - pris)
          s.prendre(n); pris += n
        }
      })
      p.tags.remove(g[0])
      etat.reste.forEach(x => p.server.runCommandSilent('ftbquests change_progress ' + p.username + ' complete ' + x.code))
      console.info('[Atheria remise] ' + p.username + ' : ' + g[0])
      return 1
    })))
  })
  racine.then(Commands.literal('dossier_caf').then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
    try { return remiseDossier(Arguments.PLAYER.getResult(ctx, 'joueur')) } catch (e) { console.error('[Atheria remise] dossier_caf : ' + e); return 0 }
  })))
  Object.keys(REMISES.livraisons).forEach(k => {
    racine.then(Commands.literal('livrer_' + k).then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
      try { return remiseLivrer(Arguments.PLAYER.getResult(ctx, 'joueur'), k) } catch (e) { console.error('[Atheria remise] livrer_' + k + ' : ' + e); return 0 }
    })))
  })
  event.register(racine)
})
