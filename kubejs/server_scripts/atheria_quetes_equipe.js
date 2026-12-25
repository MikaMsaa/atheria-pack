// Atheria - quêtes en équipe (Mika 1/12 : « fonctionnel individuellement et collectivement, anticiper toutes situations »).
// FTB Quests partage déjà l'avancée du livre entre les membres d'une alliance (équipe FTB Teams, 4 au plus).
// Mais les étapes de l'histoire sont des tags posés sur UN joueur (bouton d'un PNJ, récompense réclamée) : le coéquipier
// qui n'a pas parlé au PNJ ou pas réclamé la récompense n'avait pas le tag, et les PNJ suivants l'ignoraient.
// Ici, toutes les 2 secondes, chaque alliance met ses tags d'histoire en commun :
//  - un tag d'histoire gagné par un membre est noté dans la fiche de l'alliance (données du serveur) puis donné à tous,
//    y compris à ceux qui sont hors ligne (ils le reçoivent à leur reconnexion) ;
//  - un choix exclusif (PAF ou Passeurs, sort de Hajar, camp du final, confiance du Foundi) vaut pour toute l'alliance :
//    le premier choix noté gagne, un choix contraire est retiré au joueur et il est prévenu ;
//  - un joueur qui rejoint une alliance garde ses étapes et les apporte, sauf ses choix contraires à ceux de l'alliance ;
//    FTB Quests fusionne alors son livre dans celui de l'alliance : si les deux avaient fait un choix exclusif différent
//    (PAF et Passeurs, péage, journal, Hajar, camp du final), le livre se retrouvait avec les deux voies finies. Le livre
//    est remis d'accord : la voie de l'alliance reste, l'autre est rouverte puis fermée par le livre comme d'habitude ;
//  - un joueur qui quitte une alliance (départ, exclusion, alliance dissoute) garde ses tags ET le livre de quêtes de
//    l'alliance : FTB Quests ne lui rendait que ses récompenses réclamées, son livre repartait de zéro alors que les PNJ
//    le traitaient comme avancé. Ici l'avancée du livre de l'alliance quittée est recopiée dans son livre personnel ;
//  - le contrôle de Rayek (q_ch1_checkpoint) reste personnel : il ouvre Longoni, chacun le passe lui-même ;
//  - certains tags en annulent d'autres pour toute l'alliance (Vinicius abattu : plus de contrats des Coupeurs).
// Un joueur sans alliance n'est pas concerné. L'aura, les titres et les Puffs restent personnels.
// Opérateurs : /atheria_equipe etat <joueur> | oublier <joueur> <tag> (retire un tag à toute l'alliance, pour rejouer une étape).

var EQUIPE = {
  cle: 'atheria_equipes',
  periode: 40,
  prefixes: ['q_ch', 'choix_', 'camp_final_', 'chapitre_'],
  // jamais partagés : chacun passe lui-même le contrôle de Rayek, qui ouvre Longoni (Mika 2/12, fermeture de Longoni)
  prives: ['q_ch1_checkpoint'],
  exacts: ['peage_franchi', 'peage_paye', 'vinicius_abattu', 'coupeurs_ok', 'traitre_goblini', 'confiance_goblini',
    'confiance_fundi', 'fundi_hostile', 'kayssi_alliee', 'cassettes_rendues', 'traversee_sud', 'traversee_ok',
    'archives_30', 'boitier_installe', 'dossier_remede_ok', 'salto_diffusee_joueur', 'radio_3_points',
    'angellow_vu', 'angellow_respect', 'sirene_tenue', 'lune_de_sang_tenue'],
  // choix exclusifs : [clé, texte pour le joueur, tags]
  groupes: [
    ['ch1', 'le choix du chapitre 1', ['choix_ch1_paf', 'choix_ch1_passeurs']],
    ['hajar', 'le sort de Hajar', ['choix_hajar_goblini', 'choix_hajar_enfants', 'choix_hajar_paf', 'choix_hajar_fuite']],
    ['final', 'le camp du final', ['camp_final_remede', 'camp_final_graine', 'camp_final_ordre', 'camp_final_mer']],
    ['fundi', 'la réponse au Foundi', ['confiance_fundi', 'fundi_hostile']],
    ['kayssi', 'la réponse à Kayssi', ['kayssi_alliee', 'cassettes_rendues']]
  ],
  // tag présent dans l'alliance -> tags retirés à toute l'alliance
  annule: { vinicius_abattu: ['coupeurs_ok'], traitre_goblini: ['confiance_goblini'] },
  noms: {
    choix_ch1_paf: 'la PAF', choix_ch1_passeurs: 'les Passeurs',
    choix_hajar_goblini: 'Hajar confiée aux Goblini', choix_hajar_enfants: 'Hajar laissée aux Enfants',
    choix_hajar_paf: 'Hajar remise à la PAF', choix_hajar_fuite: 'la fuite avec Hajar',
    camp_final_remede: 'le camp du Remède', camp_final_graine: 'le camp de la Graine',
    camp_final_ordre: 'le camp de l\'Ordre', camp_final_mer: 'le camp de la Mer',
    confiance_fundi: 'la confiance du Foundi', fundi_hostile: 'la colère du Foundi',
    kayssi_alliee: 'Kayssi ralliée contre Pax', cassettes_rendues: 'les cassettes rendues à la PAF'
  },
  // choix exclusifs du livre : [quête mère, [[quête fille, tag qui dit que l'alliance a pris cette voie], ...]]
  livre: [
    ['39FBED3BC64098C7', [['75904C602107C24C', 'choix_ch1_paf'], ['241F0E35768EBFE6', 'choix_ch1_passeurs']]],
    ['5A1F31911D79EF4B', [['67F798064B271A21', 'peage_paye'], ['1FA2D01AB6A2EDA6', 'vinicius_abattu'], ['66F4C56ED102C5EF', '']]],
    ['74E97CF7DD469DB3', [['7EF891538C7A0155', 'confiance_goblini'], ['3347E7767A4459B5', 'traitre_goblini']]],
    ['3F2732E6F1341840', [['73819ABC084FE688', 'choix_hajar_goblini'], ['43DD52F72F246C26', 'choix_hajar_enfants'],
      ['706A4445534DC455', 'choix_hajar_paf'], ['681401614C468910', 'choix_hajar_fuite']]],
    ['4B7CD6BD8DBD12A9', [['245F66FF2440AA69', 'camp_final_remede'], ['3F28E6DC0392B4E8', 'camp_final_graine'],
      ['31347BC822048BBB', 'camp_final_ordre'], ['547954D5039113D5', 'camp_final_mer']]]
  ],
  groupeDe: {},
  cache: null,
  api: null,
  ftbq: null
}
EQUIPE.groupes.forEach(g => g[2].forEach(t => { EQUIPE.groupeDe[t] = g[0] }))

function atheriaEquipePartage(tag) {
  if (EQUIPE.prives.indexOf(tag) >= 0) return false
  if (EQUIPE.exacts.indexOf(tag) >= 0) return true
  for (var i = 0; i < EQUIPE.prefixes.length; i++) if (tag.indexOf(EQUIPE.prefixes[i]) == 0) return true
  return false
}

function atheriaEquipeLire(server) {
  if (EQUIPE.cache) return EQUIPE.cache
  var brut = String(server.persistentData.getString(EQUIPE.cle) || ''), d = null
  try { d = brut ? JSON.parse(brut) : null } catch (e) { d = null }
  EQUIPE.cache = d || {}
  return EQUIPE.cache
}

function atheriaEquipeEcrire(server) {
  server.persistentData.putString(EQUIPE.cle, JSON.stringify(EQUIPE.cache || {}))
}

// alliance FTB du joueur : { id, chef, membres } ou null s'il joue seul
function atheriaEquipeDe(p) {
  try {
    if (!EQUIPE.api) EQUIPE.api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')
    var api = EQUIPE.api.api()
    if (!api.isManagerLoaded()) return null
    var t = api.getManager().getTeamForPlayerID(p.uuid)
    if (!t.isPresent()) return null
    var team = t.get()
    if (!team.isPartyTeam()) return null
    return { id: String(team.getId()), chef: String(team.getOwner()), membres: team.getMembers().size() }
  } catch (e) { return null }
}

function atheriaEquipeTagsDe(p) {
  var r = []
  p.tags.forEach(t => { var s = String(t); if (atheriaEquipePartage(s)) r.push(s) })
  return r
}

function atheriaEquipeDire(p, texte) {
  try { atheriaHudRadio(p, 'radio', texte, 'Alliance :') } catch (e) { p.tell(Text.of('Alliance : ' + texte).gold()) }
}

// Départ d'une alliance : le livre de quêtes de l'alliance quittée est recopié dans le livre du joueur (son livre
// personnel, ou celui de sa nouvelle alliance s'il en a changé d'un coup). Les récompenses déjà réclamées le restent.
function atheriaEquipeLivre(p, ancienId) {
  try {
    var F = atheriaEquipeFtbq(), fichier = F.SQF.INSTANCE
    if (!fichier) return false
    var vieux = fichier.getNullableTeamData(F.UUID.fromString(ancienId)), mien = F.TD.get(p)
    if (!vieux || !mien || String(mien.getTeamId()) == ancienId) return false
    mien.mergeData(vieux)
    mien.clearCachedProgress()
    mien.markDirty()
    F.Net.sendToPlayer(p, new F.Sync(mien))
    console.info('[EQUIPE] ' + p.username + ' a quitté l\'alliance ' + ancienId.substring(0, 8) + ' : livre de quêtes recopié')
    return true
  } catch (e) { console.error('[EQUIPE] livre : ' + e); return false }
}

// Délais des contrats (24 h) : FTB Quests ne les recopie pas quand un joueur change d'équipe (TeamData.copyData, mergeData).
// Créer une alliance rouvrait donc tous les contrats du jour, payés à nouveau à chaque alliance créée ou quittée. Le délai le
// plus long suit maintenant le joueur, dans l'instant : un contrat de présence se valide seul en 1 seconde.
// S'il rejoint l'alliance d'un autre, rien ne change pour elle : il ne ferme pas les contrats de ses alliés.
function atheriaEquipeDelais(ev) {
  var equipe = ev.getTeam(), avant = ev.getPreviousTeam()
  if (!avant.isPresent() || (equipe.isPartyTeam() && String(equipe.getOwner()) != String(ev.getPlayerId()))) return
  var F = atheriaEquipeFtbq(), fichier = F.SQF.INSTANCE
  var vieux = fichier.getNullableTeamData(avant.get().getId()), neuf = fichier.getNullableTeamData(equipe.getId())
  if (!vieux || !neuf) return
  // champ privé de TeamData : lu et réécrit par la sauvegarde de FTB Quests
  var pris = vieux.serializeNBT().getCompound('repeatable'), t = neuf.serializeNBT(), delais = t.getCompound('repeatable'), n = 0
  pris.getAllKeys().forEach(k => { if (pris.getLong(k) > delais.getLong(k)) { delais.putLong(k, pris.getLong(k)); n++ } })
  if (n == 0) return
  t.put('repeatable', delais)
  neuf.deserializeNBT(t)
  neuf.markDirty()
  F.Net.sendToPlayers(equipe.getOnlineMembers(), new F.Sync(neuf))
  console.info('[EQUIPE] ' + neuf.getName() + ' : ' + n + ' délai(s) de contrat gardé(s) au changement d\'alliance')
}

// abonné une seule fois par lancement (un /reload en ajouterait un de plus) ; la fonction, elle, suit chaque /reload
if (global.atheriaRelais) {
  global.atheriaRelais.equipe = atheriaEquipeDelais
  if (!global.atheriaRelais.equipeEcoute) {
    global.atheriaRelais.equipeEcoute = true
    Java.loadClass('dev.ftb.mods.ftbteams.api.event.TeamEvent').PLAYER_CHANGED.register(ev => {
      try { global.atheriaRelais.equipe(ev) } catch (e) { console.error('[EQUIPE] délais des contrats : ' + e) }
    })
  }
}

function atheriaEquipeFtbq() {
  if (!EQUIPE.ftbq) EQUIPE.ftbq = {
    SQF: Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile'),
    TD: Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData'),
    Sync: Java.loadClass('dev.ftb.mods.ftbquests.net.SyncTeamDataMessage'),
    Net: Java.loadClass('dev.architectury.networking.NetworkManager'),
    UUID: Java.loadClass('java.util.UUID'),
    QOB: Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase')
  }
  return EQUIPE.ftbq
}

// Arrivée dans une alliance : si le livre fusionné a deux voies finies pour un même choix exclusif, seule la voie de
// l'alliance (celle dont le tag est dans sa fiche, sinon la première) reste finie. « p » = un membre en ligne.
function atheriaEquipeAccorder(server, p, fiche) {
  try {
    var F = atheriaEquipeFtbq(), fichier = F.SQF.INSTANCE
    if (!fichier) return
    var td = F.TD.get(p), voulues = {}, quetes = {}
    EQUIPE.livre.forEach(g => g[1].forEach(c => { voulues[c[0]] = true }))
    // les identifiants FTB sont des entiers 64 bits : on ne les manipule que sous leur forme de code hexadécimal
    fichier.forAllQuests(q => { var code = String(F.QOB.getCodeString(q)); if (voulues[code]) quetes[code] = q })
    EQUIPE.livre.forEach(g => {
      var finies = g[1].filter(c => quetes[c[0]] && td.isCompleted(quetes[c[0]]))
      if (finies.length < 2) return
      var garde = finies.filter(c => c[1] && fiche.t.indexOf(c[1]) >= 0)[0] || finies[0]
      finies.forEach(c => {
        if (c === garde) return
        server.runCommandSilent('ftbquests change_progress ' + p.username + ' reset ' + c[0])
        console.info('[EQUIPE] livre remis d\'accord (' + p.username + ') : ' + c[0] + ' rouverte, ' + garde[0] + ' gardée')
      })
    })
  } catch (e) { console.error('[EQUIPE] accord du livre : ' + e) }
}

// met une alliance en commun ; « joueurs » = ses membres en ligne, le chef en premier. Renvoie true si la fiche a changé.
function atheriaEquipeUnir(fiche, joueurs) {
  var change = false
  if (!fiche.t) fiche.t = []
  if (!fiche.x) fiche.x = {}
  if (!fiche.m) fiche.m = []
  var connus = {}
  if (fiche.t.some(t => !atheriaEquipePartage(t))) { fiche.t = fiche.t.filter(t => atheriaEquipePartage(t)); change = true }
  fiche.t.forEach(t => { connus[t] = true })
  joueurs.forEach(p => {
    var id = String(p.uuid)
    if (fiche.m.indexOf(id) < 0) { fiche.m.push(id); change = true }
    // tags retirés par un opérateur pendant que ce membre était hors ligne
    if (fiche.r) Object.keys(fiche.r).forEach(t => {
      var k = fiche.r[t].indexOf(id)
      if (k < 0) return
      fiche.r[t].splice(k, 1)
      if (fiche.r[t].length == 0) delete fiche.r[t]
      if (p.tags.contains(t)) p.removeTag(t)
      change = true
    })
    atheriaEquipeTagsDe(p).forEach(t => {
      var g = EQUIPE.groupeDe[t]
      if (g) {
        if (!fiche.x[g]) { fiche.x[g] = t; change = true }
        if (fiche.x[g] != t) {
          // choix contraire à celui de l'alliance : retiré, le joueur est prévenu
          p.removeTag(t)
          var grp = EQUIPE.groupes.filter(x => x[0] == g)[0]
          atheriaEquipeDire(p, grp[1] + ', c\'est déjà décidé : ' + (EQUIPE.noms[fiche.x[g]] || fiche.x[g]) + '. Ton choix personnel ne compte plus.')
          return
        }
      }
      if (!connus[t]) { connus[t] = true; fiche.t.push(t); change = true }
    })
  })
  // annulations : valables pour toute l'alliance
  var retires = {}
  Object.keys(EQUIPE.annule).forEach(k => { if (connus[k]) EQUIPE.annule[k].forEach(t => { retires[t] = true }) })
  var avant = fiche.t.length
  fiche.t = fiche.t.filter(t => !retires[t])
  if (fiche.t.length != avant) change = true
  joueurs.forEach(p => {
    Object.keys(retires).forEach(t => { if (p.tags.contains(t)) p.removeTag(t) })
    fiche.t.forEach(t => { if (!p.tags.contains(t)) p.addTag(t) })
  })
  return change
}

function atheriaEquipeTour(server) {
  var par = {}, ordre = [], arrivees = {}
  server.players.forEach(p => {
    var a = atheriaEquipeDe(p)
    // suivi des départs : l'alliance du joueur au dernier contrôle est notée sur lui
    var avant = String(p.persistentData.getString('atheria_alliance') || ''), ici = a ? a.id : ''
    if (avant != ici) {
      if (avant && atheriaEquipeLivre(p, avant)) atheriaEquipeDire(p, 'tu as quitté ton alliance : tu gardes son livre de quêtes et ses étapes d\'histoire.')
      p.persistentData.putString('atheria_alliance', ici)
      if (ici) arrivees[ici] = p
    }
    if (!a) return
    if (!par[a.id]) { par[a.id] = []; ordre.push(a.id) }
    if (a.chef == String(p.uuid)) par[a.id].unshift(p); else par[a.id].push(p)
  })
  if (ordre.length == 0) return
  var d = atheriaEquipeLire(server), change = false
  ordre.forEach(id => {
    if (!d[id]) { d[id] = { t: [], x: {}, m: [] } }
    if (atheriaEquipeUnir(d[id], par[id])) change = true
    if (arrivees[id]) atheriaEquipeAccorder(server, arrivees[id], d[id])
  })
  if (change) atheriaEquipeEcrire(server)
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % EQUIPE.periode != 7 || server.players.isEmpty()) return
  try { atheriaEquipeTour(server) } catch (e) { console.error('[EQUIPE] ' + e) }
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands } = event
  var Arg = event.arguments
  event.register(Commands.literal('atheria_equipe').requires(src => src.hasPermission(2))
    .then(Commands.literal('etat').then(Commands.argument('joueur', Arg.PLAYER.create(event)).executes(ctx => {
      var p = Arg.PLAYER.getResult(ctx, 'joueur'), a = atheriaEquipeDe(p)
      var lignes = [p.username + ' : ' + (a ? 'alliance ' + a.id.substring(0, 8) + ' (' + a.membres + ' membres)' : 'sans alliance')]
      lignes.push('tags du joueur : ' + (atheriaEquipeTagsDe(p).sort().join(' ') || 'aucun'))
      if (a) {
        var f = atheriaEquipeLire(ctx.source.server)[a.id] || { t: [], x: {} }
        lignes.push('fiche de l\'alliance : ' + (f.t.slice().sort().join(' ') || 'vide'))
        lignes.push('choix : ' + (Object.keys(f.x).map(k => k + '=' + f.x[k]).join(' ') || 'aucun'))
      }
      lignes.forEach(l => ctx.source.sendSystemMessage(Text.of(l)))
      console.info('[EQUIPE] ' + lignes.join(' | '))
      return 1
    })))
    .then(Commands.literal('oublier').then(Commands.argument('joueur', Arg.PLAYER.create(event))
      .then(Commands.argument('tag', Arg.STRING.create(event)).executes(ctx => {
        var p = Arg.PLAYER.getResult(ctx, 'joueur'), tag = String(Arg.STRING.getResult(ctx, 'tag'))
        var server = ctx.source.server, a = atheriaEquipeDe(p), n = 0
        if (a) {
          var d = atheriaEquipeLire(server), f = d[a.id]
          if (f) {
            f.t = (f.t || []).filter(t => t != tag)
            Object.keys(f.x || {}).forEach(k => { if (f.x[k] == tag) delete f.x[k] })
          }
          var enLigne = {}
          server.players.forEach(q => {
            var b = atheriaEquipeDe(q)
            if (!b || b.id != a.id) return
            enLigne[String(q.uuid)] = true
            if (q.tags.contains(tag)) { q.removeTag(tag); n++ }
          })
          if (f) {
            // les membres hors ligne le perdront à leur retour
            var absents = (f.m || []).filter(id => !enLigne[id])
            if (!f.r) f.r = {}
            if (absents.length) f.r[tag] = absents; else delete f.r[tag]
            atheriaEquipeEcrire(server)
          }
        } else if (p.tags.contains(tag)) { p.removeTag(tag); n++ }
        ctx.source.sendSystemMessage(Text.of('Tag ' + tag + ' retiré à ' + n + ' joueur(s) en ligne' + (a ? ' et à la fiche de l\'alliance (les membres hors ligne le perdront à leur retour).' : '.')))
        return 1
      })))))
})
