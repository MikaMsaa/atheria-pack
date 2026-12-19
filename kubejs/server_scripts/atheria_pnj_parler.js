// Atheria - repère « on peut lui parler » (bêta du 05/12, Mika : « il n'y a aucune indication de avec quel PNJ on peut
// dialoguer »). Toutes les 2 s, chaque joueur reçoit la liste des PNJ à dialogue à moins de 40 blocs (tags dialogue.<id>
// et enfant.<id> du mod Atheria Récit). Le mod atheria_hud (1.1.9) dessine une petite bulle au-dessus de leur tête.
// 06/12 (Mika, accessibilité) : rayon 80 blocs et positions jointes (champ pos « id:x:z,... »), pour que atheria_hud
// 1.1.12 les montre aussi sur la boussole, la minicarte et la carte. La bulle au-dessus de la tête reste limitée à 40 m
// par le client (64 m pour le PNJ de l'étape). Coût : une boîte de 160 x 48 x 160 par joueur toutes les 2 s, entités
// déjà chargées seulement.
// Rien n'est chargé de force, rien n'est écrit dans le monde : un simple message au client.
var PARLER = { periode: 40, rayon: 80, dernier: {} }
// 18/12 (Mika, point 7 « Quêtes ») : « ce PNJ a quelque chose pour toi ». Champ q « id:k,... » joint au message :
// k = 1 une quête secondaire ou un contrat de ce PNJ est ouvert pour toi ; k = 2 tu portes de quoi lui livrer ou lui
// remettre (tags l_<pnj> et r_* de atheria_remises_pnj.js). Le HUD (1.1.26) pose un « ! » doré (2) ou blanc (1) sur la
// bulle au-dessus de sa tête, sur la boussole et sur la carte. Clés : nom court du PNJ dans REMISES.livraisons.
var PARLER_PNJ = {
  // tag dialogue.<id> -> clé de livraison
  dialogue: { brigadier_rayek: 'rayek', zaida: 'zaida', skipoutchou: 'skipoutchou', jeffrey: 'ichame', le_foundi_flat: 'foundi',
    bacar_b: 'bacar', eniy: 'eniy', chef_atelier: 'mze', brigadiere_kayssi: 'kayssi', kamel_galeries: 'kamel', kamel_cellule: 'kamel',
    kamel_feu: 'kamel', kamel_pont: 'kamel', kamel_morsure: 'kamel' },
  // remises en main propre (tag porté par le joueur quand la remise est possible) -> clé du PNJ qui reçoit
  remises: { r_caisse_kamel: 'kamel', r_cle_kayssi: 'kayssi', r_prevenir_kamel: 'kamel', r_antifongique_kamel: 'kamel',
    r_payer_peage: 'bacar', r_plan_skip: 'skipoutchou', r_journal_kayssi: 'kayssi', r_formation_eniy: 'eniy', r_stocks_eniy: 'eniy',
    r_infos_bacar: 'bacar', r_dossier_caf: 'rayek' },
  // étapes de l'histoire qui se règlent chez un PNJ sans passer par une livraison (tag porté tant que l'étape est
  // ouverte, atheria_remises_pnj.js) : « ! » blanc tant qu'on n'a rien à lui remettre (revue du 18/12 : le dossier CAF
  // ouvert ne montrait rien sur Rayek tant qu'on n'avait pas un papier sur soi)
  ouvertes: { q_dossier_caf: 'rayek', q_kayssi_convoque: 'kayssi' }
}

// ce que chaque PNJ a pour ce joueur : { cle: 1 ou 2 }
function atheriaParlerQuetes(p) {
  var etat = {}
  Object.keys(PARLER_PNJ.remises).forEach(tag => { if (p.tags.contains(tag)) etat[PARLER_PNJ.remises[tag]] = 2 })
  Object.keys(PARLER_PNJ.ouvertes).forEach(tag => { var k = PARLER_PNJ.ouvertes[tag]; if (!etat[k] && p.tags.contains(tag)) etat[k] = 1 })
  if (typeof REMISES === 'undefined') return etat
  Object.keys(REMISES.livraisons).forEach(k => { if (p.tags.contains('l_' + k)) etat[k] = 2 })
  try {
    var liv = remisesLivraisons(), td = remisesJ().TD.get(p)
    if (!td) return etat
    Object.keys(liv).forEach(k => {
      if (etat[k]) return
      liv[k].forEach(q => { if (!etat[k] && !td.isCompleted(q) && td.canStartTasks(q)) etat[k] = 1 })
    })
  } catch (e) { }
  return etat
}

function atheriaParlerListe(p) {
  var r = PARLER.rayon, ids = [], quetes = null, q = []
  var boite = AABB.of(p.x - r, p.y - 24, p.z - r, p.x + r, p.y + 24, p.z + r)
  p.level.getEntitiesWithin(boite).forEach(e => {
    if (!e.isAlive() || e.isPlayer()) return
    var ok = false, cle = null
    e.tags.forEach(t => {
      var s = '' + t
      if (s.indexOf('dialogue.') == 0 || s.indexOf('enfant.') == 0) ok = true
      if (s.indexOf('dialogue.') == 0 && PARLER_PNJ.dialogue[s.substring(9)]) cle = PARLER_PNJ.dialogue[s.substring(9)]
    })
    if (!ok) return
    // à plat dans un cercle (la boîte est carrée)
    var dx = e.x - p.x, dz = e.z - p.z
    if (dx * dx + dz * dz > r * r) return
    ids.push({ id: Number(e.getId()), x: Math.round(e.x), z: Math.round(e.z) })
    if (cle) {
      if (!quetes) quetes = atheriaParlerQuetes(p)
      if (quetes[cle]) q.push(Number(e.getId()) + ':' + quetes[cle])
    }
  })
  ids.sort((a, b) => a.id - b.id)
  return { ids: ids.map(i => i.id).join(','), pos: ids.map(i => i.id + ':' + i.x + ':' + i.z).join(','), q: q.join(',') }
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % PARLER.periode != 7) return
  server.players.forEach(p => {
    try {
      var liste = atheriaParlerListe(p), nom = '' + p.username
      // liste vide deux fois de suite : inutile de la renvoyer
      if (liste.ids === '' && PARLER.dernier[nom] === '') return
      PARLER.dernier[nom] = liste.ids
      atheriaHud(p, { t: 'parler', ids: liste.ids, pos: liste.pos, q: liste.q })
    } catch (e) {
      console.warn('[Atheria parler] ' + e)
    }
  })
})

PlayerEvents.loggedOut(event => { delete PARLER.dernier['' + event.player.username] })
