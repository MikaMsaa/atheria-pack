// Atheria - objets de quête perdus (Mika 1/12 : « anticiper les potentielles erreurs et alternatives »).
// Un objet d'histoire vient d'un coffre Lootr (une copie par joueur, une seule fois) ou d'un PNJ. S'il est perdu
// (mort loin du corps, lave, jeté, détruit), la quête était bloquée pour de bon. Ici :
//  - toutes les 5 secondes, le serveur note les objets d'histoire que chaque joueur a eus en main (au plus le nombre demandé) ;
//  - /objets_perdus rend au joueur ceux qu'il a déjà eus, qu'il n'a plus sur lui et qu'une quête de son alliance attend
//    encore (tâche pas finie). Un objet déjà remis à une quête qui le consomme n'est jamais rendu, et pour une remise
//    en plusieurs fois seul le reste à remettre est rendu ;
//  - quelques objets servent toute la saison (carnet, cartes, montre de Kamel) : ils sont rendus même sans quête en attente ;
//  - délai de 5 minutes entre deux demandes ; chaque objet rendu est noté dans le journal du serveur ;
//  - quand un objet attendu quitte l'inventaire, le joueur reçoit une fois le rappel de la commande.
// Les plaques de station (ch4) ne sont pas concernées : les perdre fait partie de la quête, et les 3 stations les
// redonnent (atheria_chapitre4.js).
// Liste générée depuis les quêtes : objet -> [identifiant de tâche FTB, nombre demandé, 1 si la quête consomme l'objet].
var SECOURS = {
  vus: 'atheria_objets_vus',
  delai: 'atheria_objets_delai',
  attenteMs: 300000,
  toujours: { 'atheria:carnet_survivant': 1, 'atheria:carte_caf': 1, 'atheria:carte_citoyen': 1, 'atheria:montre_kamel': 1 },
  // triche du 25/12 : un ami tendait sa carte CAF ou sa montre de Kamel 5 s, la rangeait, et l'autre la « retrouvait »
  // (4 bons par jour, Passeurs ouverts sans la quête). Ces objets ne sont rendus qu'à qui a reçu lui-même la récompense
  // du livre qui les donne (identifiants de récompense FTB), et chaque objet au plus une fois par 24 h.
  recompenses: { 'atheria:carte_caf': ['4D0CCEA469DD2B0F'], 'atheria:carte_citoyen': ['7C7EC3D8FABCD859', '52DFEB8249A2FCCD'],
    'atheria:montre_kamel': ['1B347FEDD28253CA'] },
  rendus: 'atheria_objets_rendus',
  rendusMs: 86400000,
  taches: {
    'atheria:badge_somaco': [['07EAA2F389CA1196', 1, 0]],
    'atheria:caisse_medocs': [['31F9C96D127AC985', 1, 1]],
    'atheria:carnet_hajar': [['2A9091C73ECDC72B', 1, 0]],
    'atheria:carnet_rayade_fin': [['28026FE646BBE4AE', 1, 0]],
    // essai du chapitre 3 (20/12) : le boîtier ne se fabrique pas et sa tâche est une étape, pas un objet : perdu avant la tour, c'était bloqué
    'atheria:boitier_ecoute': [['12513C8854D79388', 1, 1]],
    'atheria:carte_galeries': [['0F2DE7104370AD3A', 1, 0]],
    'atheria:cle_cellule': [['221C0AF33E98BBBD', 1, 1]],
    'atheria:cle_galeries': [['0EC6937C2372F6C4', 1, 1]],
    'atheria:dossier_remede': [['5A2A30445A5E0DEC', 1, 0]],
    // essai du chapitre 5 (21/12) : le coffre-fort ne donne les cassettes qu'une fois ; perdues, ni Kayssi ni l'émetteur
    // ne pouvaient plus rien en faire. Attendues tant que « Diffuser la vraie voix » n'est pas faite (voir secoursAttendu).
    'atheria:cassette_salto': [['20987667B11C1905', 1, 0]],
    'atheria:dossier_symbiose': [['5990632078F233A9', 1, 0], ['6FC3657BBE4CBC19', 1, 0], ['495287597CD29FEA', 1, 0]],
    'atheria:fiche_quarantaine': [['4A28468F61AE8E1A', 1, 0], ['6C56F88FD36BB6E0', 1, 1]],
    'atheria:fusible_somaco': [['541EC5A9F88AC188', 1, 0]],
    'atheria:journal_operateur': [['7DFBDB720001C8D6', 1, 0], ['5113AE3B6A41E7B5', 1, 1], ['55B69A9C9E337EE9', 1, 1]],
    'atheria:justificatif': [['6CEE822F8AD4AAFD', 1, 1]],
    'atheria:photo_identite': [['3A35C4153427B870', 1, 1]],
    'atheria:rib': [['3B92E81B4BE9CA3C', 1, 1]],
    'atheria:photo_famille': [['61BA1E1BBD1634F3', 1, 0]],
    'atheria:plaque_identite': [['50DABC5A7E222863', 3, 1]],
    'atheria:archive_01': [['4A463DE9E78CD64C', 1, 0]],
    'atheria:archive_02': [['29DF908940E3AC2F', 1, 0], ['469C69C0AC22367C', 1, 0]],
    'atheria:archive_03': [['210FF1544C5FA30A', 1, 0]],
    'atheria:archive_04': [['0012D45A97E59B5C', 1, 0], ['5A5CE122226DEC3E', 1, 0]],
    'atheria:archive_05': [['51B6492710371055', 1, 0], ['085A7CF28245273A', 1, 0]],
    'atheria:archive_06': [['72FA49254B03D0EF', 1, 0], ['1845AEABEFFAC34D', 1, 0]],
    'atheria:archive_07': [['060D22D55EF2E661', 1, 0]],
    'atheria:archive_08': [['140273842558CD12', 1, 0]],
    'atheria:archive_09': [['49D5E6C6CA2951B3', 1, 0], ['66180B114660FB45', 1, 0]],
    'atheria:archive_10': [['60DE353886740BA3', 1, 0]],
    'atheria:archive_11': [['6DE73BA510E429EE', 1, 0]],
    'atheria:archive_12': [['3CBA4BECE7D219F1', 1, 0]],
    'atheria:archive_13': [['7AB47547FD5F9C81', 1, 0]],
    'atheria:archive_14': [['7D2C527556351432', 1, 0]],
    'atheria:archive_15': [['0B8431AD9E83A175', 1, 0]],
    'atheria:archive_16': [['25FF76B56D7260C7', 1, 0]],
    'atheria:archive_17': [['5CCD501AD66B7605', 1, 0]],
    'atheria:archive_18': [['46C6FA08D660D7D1', 1, 0]],
    'atheria:archive_19': [['19CC4F6E2D590845', 1, 0]],
    'atheria:archive_20': [['143EFAF943EDE5EE', 1, 0], ['36D090C6153ADB2E', 1, 0]],
    'atheria:archive_21': [['3A135BE2990FFC46', 1, 0], ['4C0E9B179C0CF630', 1, 0]],
    'atheria:archive_22': [['31849BFFDA7CAE82', 1, 0]],
    'atheria:archive_23': [['023D2CB8226E236E', 1, 0]],
    'atheria:archive_24': [['27B1C57338293564', 1, 0]],
    'atheria:archive_25': [['46BD9CB9FF88B47F', 1, 0]],
    'atheria:archive_26': [['031F1E8F94BF521E', 1, 0]],
    'atheria:archive_27': [['5BB97E047DB2EEE5', 1, 0]],
    'atheria:archive_28': [['15DB608E1705ADD2', 1, 0]],
    'atheria:archive_29': [['1123C448EE92C2E4', 1, 0]],
    'atheria:archive_30': [['4D3A122DD88C6C14', 1, 0], ['416AC095C6EF3C93', 1, 0]],
    'atheria:archive_31': [['3EFB5EC8C9B255DB', 1, 0]],
    'atheria:archive_32': [['37556C7CF1FCBFA9', 1, 0]],
    'atheria:archive_33': [['62E447650159FB68', 1, 0], ['7B8DE6F693106D4A', 1, 0]],
    'atheria:archive_34': [['5FC6D8B5E8C0853D', 1, 0]],
    'atheria:archive_35': [['4ACA328976676595', 1, 0]],
    'atheria:archive_36': [['361FB8CF6F452C27', 1, 0]],
    'atheria:archive_37': [['436DE53360E9030D', 1, 0]],
    'atheria:archive_38': [['6A833E400415A427', 1, 0]],
    'atheria:archive_39': [['71A64AC047D9F90A', 1, 0]],
    'atheria:archive_40': [['41F878A23EEE7E1D', 1, 0]],
    'atheria:puff_1': [['6188E435B06A7031', 1, 0]],
    'atheria:puff_2': [['4CCE08C55DCA5E2E', 1, 0]],
    'atheria:puff_3': [['7DFD55BD92C816D2', 1, 0]],
    'atheria:puff_4': [['6734ED8567FF268A', 1, 0]],
    'atheria:puff_5': [['001DA06241E42BD5', 1, 0]],
    'atheria:puff_6': [['077E76665D12CE08', 1, 0]],
    'atheria:puff_7': [['3190DE3590B2CA1D', 1, 0]],
    'atheria:puff_8': [['58E330CC7A92CA9D', 1, 0]],
    'atheria:puff_9': [['2CC6EC9346A2BA7A', 1, 0]],
    'atheria:puff_10': [['15BF2CAD0CB3EEAA', 1, 0]],
  },
  // noms français (le serveur ne connaît que la clé de traduction), repris de startup_scripts
  noms: {
    'atheria:archive_01': "Archive 01",
    'atheria:archive_02': "Archive 02",
    'atheria:archive_03': "Archive 03",
    'atheria:archive_04': "Archive 04",
    'atheria:archive_05': "Archive 05",
    'atheria:archive_06': "Archive 06",
    'atheria:archive_07': "Archive 07",
    'atheria:archive_08': "Archive 08",
    'atheria:archive_09': "Archive 09",
    'atheria:archive_10': "Archive 10",
    'atheria:archive_11': "Archive 11",
    'atheria:archive_12': "Archive 12",
    'atheria:archive_13': "Archive 13",
    'atheria:archive_14': "Archive 14",
    'atheria:archive_15': "Archive 15",
    'atheria:archive_16': "Archive 16",
    'atheria:archive_17': "Archive 17",
    'atheria:archive_18': "Archive 18",
    'atheria:archive_19': "Archive 19",
    'atheria:archive_20': "Archive 20",
    'atheria:archive_21': "Archive 21",
    'atheria:archive_22': "Archive 22",
    'atheria:archive_23': "Archive 23",
    'atheria:archive_24': "Archive 24",
    'atheria:archive_25': "Archive 25",
    'atheria:archive_26': "Archive 26",
    'atheria:archive_27': "Archive 27",
    'atheria:archive_28': "Archive 28",
    'atheria:archive_29': "Archive 29",
    'atheria:archive_30': "Archive 30",
    'atheria:archive_31': "Archive 31",
    'atheria:archive_32': "Archive 32",
    'atheria:archive_33': "Archive 33",
    'atheria:archive_34': "Archive 34",
    'atheria:archive_35': "Archive 35",
    'atheria:archive_36': "Archive 36",
    'atheria:archive_37': "Archive 37",
    'atheria:archive_38': "Archive 38",
    'atheria:archive_39': "Archive 39",
    'atheria:archive_40': "Archive 40",
    'atheria:badge_somaco': "Badge Somaco (Idriss, stagiaire)",
    'atheria:caisse_medocs': "Caisse de médicaments",
    'atheria:carnet_hajar': "Carnet de Hajar",
    'atheria:carnet_rayade_fin': "Dernières pages du carnet de Rayade",
    'atheria:carnet_survivant': "Carnet de survivant (signé « R. »)",
    'atheria:carte_caf': "Carte CAF",
    'atheria:carte_citoyen': "Carte citoyen",
    'atheria:boitier_ecoute': "Boîtier d'écoute",
    'atheria:carte_galeries': "Carte des galeries",
    'atheria:cle_cellule': "Clé de cellule",
    'atheria:cle_galeries': "Clé des galeries",
    'atheria:dossier_remede': "Dossier remède",
    'atheria:cassette_salto': "Cassettes de Salto",
    'atheria:dossier_symbiose': "Dossier VENOM",
    'atheria:fiche_quarantaine': "Fiche de quarantaine",
    'atheria:fusible_somaco': "Fusible Somaco",
    'atheria:journal_operateur': "Journal de l'opérateur radio",
    'atheria:justificatif': "Justificatif de domicile",
    'atheria:montre_kamel': "Montre de Kamel",
    'atheria:photo_famille': "Photo de famille",
    'atheria:photo_identite': "Photo d'identité",
    'atheria:plaque_identite': "Plaque d'identité PAF",
    'atheria:puff_1': "Puff Fraise-Givrée",
    'atheria:puff_10': "Puff Édition Collector",
    'atheria:puff_2': "Puff Mangue Tropicale",
    'atheria:puff_3': "Puff Cola Glacé",
    'atheria:puff_4': "Puff Raisin Bleu",
    'atheria:puff_5': "Puff Pastèque Menthe",
    'atheria:puff_6': "Puff Barbe à Papa",
    'atheria:puff_7': "Puff Litchi Rose",
    'atheria:puff_8': "Puff Ice Mojito",
    'atheria:puff_9': "Puff Énergie Rouge",
    'atheria:rib': "RIB",
  },
  J: null,
  rappel: {}
}

function secoursJ() {
  if (!SECOURS.J) SECOURS.J = {
    SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
  }
  return SECOURS.J
}

function secoursLire(p) {
  var brut = String(p.persistentData.getString(SECOURS.vus) || '')
  try { return brut ? JSON.parse(brut) : {} } catch (e) { return {} }
}

// compte ce que le joueur porte : inventaire ET sacs à dos (tenus ou portés sur le dos, Mika 6/12 : un objet rangé dans
// le sac n'est pas perdu) ; qautoSources vient de atheria_quetes_auto.js
function secoursCompter(p) {
  var n = {}
  var piles = []
  if (typeof qautoSources === 'function') {
    try { qautoSources(p).forEach(x => piles.push(x.pile)) } catch (e) { piles = [] }
  }
  if (!piles.length) {
    var inv = p.inventory
    for (var i = 0; i < inv.getContainerSize(); i++) piles.push(inv.getItem(i))
  }
  piles.forEach(st => {
    if (st.isEmpty()) return
    var id = String(st.id)
    if (SECOURS.taches[id] || SECOURS.toujours[id]) n[id] = (n[id] || 0) + st.getCount()
  })
  return n
}

// nombre encore attendu par les quêtes de l'alliance du joueur (0 si toutes ses tâches sont finies)
function secoursAttendu(p, id) {
  // chapitre 4 : le carnet donné à Hajar est devenu le carnet de Hajar, il n'est plus « perdu »
  if (id == 'atheria:carnet_survivant' && p.tags.contains('q_ch4_hajar')) return 0
  // chapitre 5 : rendues à Kayssi, les cassettes sont à la PAF pour de bon
  if (id == 'atheria:cassette_salto' && p.tags.contains('cassettes_rendues')) return 0
  var J = secoursJ(), f = J.SQF.INSTANCE, td = J.TD.get(p), max = 0
  if (SECOURS.toujours[id]) return secoursRecompenseRecue(p, id) ? SECOURS.toujours[id] : 0
  var liste = SECOURS.taches[id] || []
  for (var i = 0; i < liste.length; i++) {
    var t = f.getTask(J.QOB.parseCodeString(liste[i][0]))
    if (!t) continue
    // déjà remis à une quête qui le consomme : il a servi, on ne le rend plus (sinon une autre quête ouverte le ferait doubler)
    if (liste[i][2] && td.isCompleted(t)) return 0
    if (!td.isCompleted(t)) max = Math.max(max, liste[i][2] ? liste[i][1] - Number(td.getProgress(t)) : liste[i][1])
  }
  return max
}

// vrai si le joueur a reçu lui-même une récompense du livre qui donne cet objet (vrai pour un objet sans récompense listée)
function secoursRecompenseRecue(p, id) {
  var rec = SECOURS.recompenses[id]
  if (!rec) return true
  var J = secoursJ(), f = J.SQF.INSTANCE, td = J.TD.get(p)
  return rec.some(r => { var w = f.getReward(J.QOB.parseCodeString(r)); return w != null && td.isRewardClaimed(p.uuid, w) })
}

function secoursNom(id) {
  return SECOURS.noms[id] || 'un objet de quête'
}

function secoursTour(server) {
  server.players.forEach(p => {
    if (p.isSpectator() || p.persistentData.contains('atheria_tournoi_sac')) return
    var a = secoursCompter(p), vus = secoursLire(p), change = false
    Object.keys(a).forEach(id => {
      var besoin = SECOURS.toujours[id] || Math.max.apply(null, SECOURS.taches[id].map(t => t[1]))
      var n = Math.min(a[id], besoin)
      if ((vus[id] || 0) < n) { vus[id] = n; change = true }
    })
    if (change) p.persistentData.putString(SECOURS.vus, JSON.stringify(vus))
    // rappel : un objet vu, encore attendu, n'est plus dans l'inventaire (une fois par objet et par session)
    var r = SECOURS.rappel[p.username] || (SECOURS.rappel[p.username] = { avant: {}, dit: {} })
    // un seul message pour tous les objets perdus d'un coup (mort) : la radio ne défile pas objet par objet
    var perdus = []
    Object.keys(r.avant).forEach(id => {
      if (a[id] || r.dit[id]) return
      try {
        if (secoursAttendu(p, id) > 0) { r.dit[id] = true; perdus.push(secoursNom(id)) }
      } catch (e) {}
    })
    if (perdus.length == 1) atheriaHudRadio(p, 'radio', perdus[0] + ' n\'est plus sur toi. S\'il est perdu, tape /objets_perdus pour le retrouver.', 'Objet de quête :')
    else if (perdus.length > 1) atheriaHudRadio(p, 'radio', perdus.length + ' objets de quête ne sont plus sur toi. Tape /objets_perdus pour les retrouver.', 'Objets de quête :')
    r.avant = a
  })
}

function secoursRendre(p) {
  if (p.persistentData.contains('atheria_tournoi_sac')) return 0
  var d = p.persistentData, now = Date.now(), dernier = Number(d.getLong(SECOURS.delai))
  var vus = secoursLire(p), a = secoursCompter(p), rendus = []
  var manque = [], recents = []
  var dejaRendus = {}
  try { dejaRendus = JSON.parse(String(d.getString(SECOURS.rendus) || '{}')) } catch (x) { dejaRendus = {} }
  Object.keys(vus).forEach(id => {
    if (!SECOURS.taches[id] && !SECOURS.toujours[id]) return
    var n = Math.min(vus[id], secoursAttendu(p, id)) - (a[id] || 0)
    if (n <= 0) return
    if (dejaRendus[id] && now - Number(dejaRendus[id]) < SECOURS.rendusMs) recents.push(secoursNom(id))
    else manque.push([id, n])
  })
  if (manque.length == 0) {
    if (recents.length) atheriaHudActionDemandee(p, 'minecraft:clock', 'Déjà rendu dans les dernières 24 h : ' + recents.join(', ') + '. Cherche dans tes coffres.', 'ambre')
    else atheriaHudActionDemandee(p, 'minecraft:bundle', 'Aucun objet de quête à retrouver : tu as tout ce que tes quêtes attendent.', 'vert')
    return 0
  }
  if (dernier && now - dernier < SECOURS.attenteMs) {
    atheriaHudActionDemandee(p, 'minecraft:clock', 'Encore ' + Math.ceil((SECOURS.attenteMs - (now - dernier)) / 60000) + ' min avant de pouvoir redemander tes objets de quête.', 'ambre')
    return 0
  }
  d.putLong(SECOURS.delai, now)
  manque.forEach(m => {
    p.give(Item.of(m[0], m[1]))
    rendus.push((m[1] > 1 ? m[1] + ' × ' : '') + secoursNom(m[0]))
    dejaRendus[m[0]] = now
  })
  d.putString(SECOURS.rendus, JSON.stringify(dejaRendus))
  atheriaHudActionDemandee(p, 'minecraft:bundle', 'Objets de quête retrouvés : ' + rendus.join(', ') + '.', 'vert')
  console.info('[SECOURS] ' + p.username + ' : ' + rendus.join(', '))
  return rendus.length
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 100 != 77 || server.players.isEmpty()) return
  try { secoursTour(server) } catch (e) { console.error('[SECOURS] ' + e) }
})

PlayerEvents.loggedOut(event => { delete SECOURS.rappel[event.player.username] })

ServerEvents.commandRegistry(event => {
  var { commands: Commands } = event
  event.register(Commands.literal('objets_perdus').executes(ctx => {
    var p = ctx.source.player
    if (!p) return 0
    try { return secoursRendre(p) } catch (e) { console.error('[SECOURS] ' + e); return 0 }
  }))
})
