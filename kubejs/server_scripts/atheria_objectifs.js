// Atheria - objectifs pour ceux qui ne lisent pas (Mika 6/12 : « des objectifs indiqués par des icônes et des sons, et
// des PNJ qui montrent au lieu d'expliquer »). Les PNJ de quête sur la carte et la boussole : fil dédié (PR #80).
// Ici :
//  - une étape de quête faite (tâche FTB Quests) : petit carillon et icône verte au-dessus de la barre d'objets, avec
//    la barre d'avancée de la quête. Chaque membre connecté de l'alliance l'entend (FTB partage le livre) ;
//  - une nouvelle quête ouverte : clochette plus grave et icône « Nouvel objectif » ;
//    (la quête finie garde le bandeau et le son de FTB Quests, on n'en rajoute pas) ;
//  - un lieu à atteindre (les 5 lieux de l'histoire de atheria_quetes_lieux.js) se voit de loin : une colonne de
//    lumière monte du lieu tant que l'étape est ouverte, pour le joueur seulement, à moins de 160 blocs.
// Le son passe par la catégorie « Joueurs » (curseur des options de son), discret. Rien pendant une cinématique.
var OBJECTIFS = {
  sonEtape: ['minecraft:block.note_block.chime', 0.55, 1.5],
  sonNouveau: ['minecraft:block.note_block.bell', 0.45, 0.8],
  colonne: { periode: 40, portee: 160, hauteur: 28 }
}

function atheriaObjSon(p, s) {
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound ' + s[0] + ' player @s ~ ~ ~ ' + s[1] + ' ' + s[2])
}

function atheriaObjTitre(o) {
  // tâche « objet » sans titre à elle : le serveur la nommait en anglais (« 16x Iron Ingot ») ; le client traduit [[objet:…]]
  try {
    if (typeof o.getItemStack === 'function' && !String(o.getRawTitle()) && typeof clarteObjet === 'function') return Number(o.getMaxProgress()) + ' × ' + clarteObjet(o.getItemStack())
  } catch (e) { }
  try { return String(o.getTitle().getString()).replace(/§./g, '') } catch (e) { return '' }
}

// appelés par FTB Quests (abonnement unique : startup_scripts/atheria_relais.js)
function atheriaObjTache(ev) {
  try {
    var t = ev.getObject(), q = t.getQuest(), td = ev.getData()
    var faites = 0, total = 0
    q.getTasksAsList().forEach(k => { total++; if (td.isCompleted(k)) faites++ })
    if (total <= 1 || faites >= total) return   // quête d'une seule étape, ou quête finie : FTB s'en charge
    var titre = atheriaObjTitre(t) || atheriaObjTitre(q)
    ev.getOnlineMembers().forEach(p => {
      if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return
      atheriaObjSon(p, OBJECTIFS.sonEtape)
      atheriaHudAction(p, 'minecraft:lime_dye', 'Étape faite' + (titre ? ' : ' + titre : ''), 'vert', faites / total)
    })
  } catch (e) {
    console.error('[Atheria objectifs] tâche : ' + e)
  }
}

// Essai du chapitre 4 (25/12). Les 4 suites de « À qui confier Hajar ? » : la voie des Goblini ou de la fuite démarre
// toute seule (sa tâche d'étape est déjà remplie) et s'annonçait comme objectif en cours pendant le choix, puis encore
// après qu'une autre voie avait été choisie. Le choix se fait devant Hajar : aucune voie n'est « l'objectif en cours ».
var OBJ_CHOIX_PNJ = ['3F2732E6F1341840']
function atheriaObjVoieDeChoix(q) {
  if (typeof EQUIPE === 'undefined') return false
  var id = String(q.getCodeString())
  return EQUIPE.livre.some(l => OBJ_CHOIX_PNJ.indexOf(l[0]) >= 0 && l[1].some(v => v[0] == id))
}

// Essai du chapitre 1 sur la 1.1.49 (25/12) : à la fin de la sirène, « Les restes de la sirène » s'annonçait comme quête
// en cours aussi à ceux qui venaient de tenir le mur (même chose pour la lune de sang du chapitre 2). Le rattrapage ne
// s'annonce plus à qui porte l'étiquette de l'événement (partagée dans l'alliance).
var OBJ_RATTRAPAGES = { '1A91DBAE0D5C0377': 'sirene_tenue', '28153527678D4A6C': 'lune_de_sang_tenue' }

function atheriaObjQuete(ev) {
  try {
    var q = ev.getObject(), titre = atheriaObjTitre(q), td = ev.getData()
    if (!titre || atheriaObjVoieDeChoix(q)) return
    var tenue = OBJ_RATTRAPAGES[String(q.getCodeString())]
    // un contrat, une archive ou un bonus facultatif qui démarre en chemin n'est pas la suite de l'histoire : la ligne le dit
    var annexe = false
    try { annexe = q.isOptional() || (typeof clarteSurtitre === 'function' && clarteSurtitre(q).indexOf('Annexe') == 0) } catch (e0) { }
    // Revue du chapitre 1 (11/12, vrai jeu) : une quête d'un seul geste (lire le panneau, ramasser une archive) démarre
    // et se finit au même instant ; la ligne « Objectif en cours » passait alors en même temps que la page « VALIDÉ »,
    // pour une quête déjà finie. On regarde 3 ticks plus tard : finie, la page de fin suffit.
    var noms = [], srv = null
    ev.getOnlineMembers().forEach(p => { noms.push('' + p.username); srv = p.server })
    if (!srv) return
    // Et quand une quête se termine en ouvrant la suivante (fin du chapitre : trois fiches à la suite), la ligne attend
    // que les fiches soient passées : nouvel essai toutes les 2 s, une minute au plus.
    var dire = (n, essais) => {
      // finie entre-temps, ou fermée par un choix exclusif fait pendant l'attente : plus rien à annoncer
      try { if (td.isCompleted(q) || !td.canStartTasks(q)) return } catch (e2) { }
      var p = srv.getPlayerList().getPlayerByName(n)
      if (!p || (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p))) return
      if (tenue && p.tags.contains(tenue)) return
      if (essais > 0 && typeof atheriaFichesEnCours === 'function' && atheriaFichesEnCours(p)) {
        srv.scheduleInTicks(40, () => dire(n, essais - 1))
        return
      }
      atheriaObjSon(p, OBJECTIFS.sonNouveau)
      atheriaHudAction(p, 'minecraft:compass', (annexe ? 'Quête annexe en cours : ' : 'Objectif en cours : ') + titre, '')
    }
    srv.scheduleInTicks(3, () => noms.forEach(n => dire(n, 30)))
  } catch (e) {
    console.error('[Atheria objectifs] quête : ' + e)
  }
}

if (global.atheriaRelais) {
  global.atheriaRelais.tache = atheriaObjTache
  global.atheriaRelais.quete = atheriaObjQuete
}

// colonnes de lumière sur les lieux à atteindre
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % OBJECTIFS.colonne.periode != 29 || server.players.isEmpty() || typeof lieuxTaches !== 'function') return
  var taches = null
  server.players.forEach(p => {
    try {
      if (p.isSpectator() || String(p.level.dimension) != 'minecraft:overworld') return
      if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return
      var portee2 = OBJECTIFS.colonne.portee * OBJECTIFS.colonne.portee
      LIEUX.zones.forEach(z => {
        var cx = (z[1] + z[4]) / 2, cz = (z[3] + z[6]) / 2
        var dx = p.x - cx, dz = p.z - cz
        if (dx * dx + dz * dz > portee2) return
        if (!taches) taches = lieuxTaches()
        var k = taches && taches[z[0]]
        if (!k) return
        var td = LIEUX.J.TD.get(p)
        if (!td || td.isCompleted(k) || !td.canStartTasks(k.getQuest())) return
        var y = Math.max(z[2], Math.min(z[5], Math.floor(p.y))) + 2, h = OBJECTIFS.colonne.hauteur
        server.runCommandSilent('particle minecraft:end_rod ' + cx + ' ' + (y + h / 2) + ' ' + cz + ' 0.15 ' + (h / 4) + ' 0.15 0.002 30 force ' + p.username)
      })
    } catch (e) {
      console.error('[Atheria objectifs] colonne : ' + e)
    }
  })
})
