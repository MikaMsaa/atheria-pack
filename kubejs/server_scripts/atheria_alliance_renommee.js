// Atheria - renommée, classement et rivalités des alliances (Mika 16/12 : « pousser le système à fond » ; règle de Mika
// du 15/12 : « personne ne doit être trop avantagé ni trop désavantagé »).
// RENOMMÉE : ce qu'une alliance fait ensemble lui rapporte des points, gardés pour toujours (le NIVEAU) et comptés pour
// la semaine (le CLASSEMENT, remis à zéro le lundi à minuit, heure de La Réunion) :
//   caisse de largage ouverte : verte 2, rouge 5, noire 8 · butin noir ramené à Longoni 5 · avant-poste pris 5,
//   puis 1 par heure tenue · raid repoussé à la base 3 · attaque d'avant-poste repoussée 3 · contrat d'alliance rempli 5 ·
//   adversaire abattu pendant une rivalité 2.
// Le classement divise les points de la semaine par la racine du nombre de membres : une alliance de 4 ne gagne pas
// juste parce qu'elle est plus nombreuse. Le lundi, la radio annonce le podium ; chaque membre des trois premières
// alliances touche 20, 12 ou 6 bons (de quoi se vanter, pas de quoi écraser les autres).
// NIVEAU (1 à 5 : 0, 30, 80, 160, 300 points) : affiché devant le nom des membres (◆2, ◆3…). Rien que du prestige.
// RIVALITÉS : quand une alliance prend un avant-poste à une autre, ou abat trois de ses membres dans la journée, les deux
// deviennent rivales pour 3 jours (radio). Chaque adversaire rival abattu rapporte 2 points.
// JOUEURS SEULS : un joueur sans alliance ouvre une caisse de largage en 45 s au lieu de 60 et touche 25 % de plus aux
// raids de sa base (atheria_largages.js, atheria_base.js).
// /alliance : le tableau de ton alliance (niveau, points, classement, rivales, membres, avant-postes, contrats).
// REVUE du 16/12 (Mika : « parfaitement fonctionnel dans toutes les situations », « personne trop avantagé ») :
//  - un adversaire abattu se compte avec le registre des coups (atheria_combat_credit.js) : avec First Aid, un joueur
//    battu tombe d'abord À TERRE et sa mort n'a plus d'auteur, donc les rivalités ne se déclenchaient jamais ;
//  - les points de rivalité ne se fabriquent pas à la chaîne : une même victime compte une fois par jour, et une
//    rivalité rapporte au plus 6 points par jour à chaque camp ;
//  - l'heure tenue d'un avant-poste ne rapporte que si un membre est connecté, et au plus 8 points par jour ;
//  - le podium demande au moins 10 points dans la semaine, et la prime va aux membres de l'alliance AU MOMENT du podium
//    (on ne rejoint pas l'alliance gagnante le lundi pour toucher la prime) ;
//  - un seul classement des alliances le lundi (celui des contrats ne passe plus à la radio en double).
var RENOMMEE = {
  fuseau: 4,
  niveaux: [0, 30, 80, 160, 300],
  podium: [20, 12, 6], podiumMin: 10,
  heuresJour: 8,
  rivalite: { duree: 3 * 24 * 3600 * 1000, abattus: 3, points: 2, parJour: 3 },
  points: { largage_vert: 2, largage_rouge: 5, largage_noir: 8, livraison_noire: 5, avantposte_pris: 5, avantposte_heure: 1, raid: 3, avantposte_defense: 3, contrat: 5 }
}

function atheriaRenSemaine() {
  // lundi 00:00 heure de La Réunion = début de semaine
  var ms = Date.now() + RENOMMEE.fuseau * 3600 * 1000
  return Math.floor((ms / 86400000 + 3) / 7)
}

var REN_ETAT = null   // copie en mémoire de persistentData atheria_renommee
function atheriaRenEtat(server) {
  if (REN_ETAT) return REN_ETAT
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_renommee') || '')) } catch (x) { e = null }
  if (!e) e = { semaine: atheriaRenSemaine(), al: {}, rivales: [], abattus: {} }
  if (!e.vus) e.vus = {}
  e.semaine = e.semaine | 0
  REN_ETAT = e
  return e
}

function atheriaRenEcrire(server, e) { REN_ETAT = e; server.persistentData.putString('atheria_renommee', JSON.stringify(e)) }
ServerEvents.loaded(event => { REN_ETAT = null })

function atheriaRenJour() { return Math.floor((Date.now() + RENOMMEE.fuseau * 3600000) / 86400000) }

function atheriaRenNiveau(total) {
  var n = 1
  for (var i = 0; i < RENOMMEE.niveaux.length; i++) if (total >= RENOMMEE.niveaux[i]) n = i + 1
  return n
}

function atheriaAllianceSeule(p) {
  return typeof atheriaAlliance !== 'function' || atheriaAlliance(p).id == String(p.uuid)
}

// une vraie alliance (équipe FTB à plusieurs), pas l'équipe personnelle d'un joueur seul
function atheriaAllianceGroupe(id) {
  try {
    var t = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api().getManager().getTeamByID(Java.loadClass('java.util.UUID').fromString(id))
    return t.isPresent() && !t.get().isPlayerTeam()
  } catch (x) { return false }
}

function atheriaRenNiveauDe(server, id) {
  var x = atheriaRenEtat(server).al[id]
  return atheriaRenNiveau(x ? x.total : 0)
}

// ajoute des points à une alliance (un joueur seul n'a pas de renommée d'alliance)
function atheriaRenommee(server, allianceId, nom, raison, fois) {
  if (!allianceId || !RENOMMEE.points[raison] || !atheriaAllianceGroupe(allianceId)) return
  var e = atheriaRenEtat(server), pts = RENOMMEE.points[raison] * (fois || 1)
  var a = e.al[allianceId] || (e.al[allianceId] = { nom: nom, total: 0, sem: 0 })
  if (raison == 'avantposte_heure') {
    // tenir des avant-postes ne doit pas écraser tout le reste : au plus 8 points par jour
    var j = atheriaRenJour()
    if (!a.h || a.h.j != j) a.h = { j: j, n: 0 }
    pts = Math.min(pts, RENOMMEE.heuresJour - a.h.n)
    if (pts <= 0) return
    a.h.n += pts
  }
  var avant = atheriaRenNiveau(a.total)
  a.nom = nom || a.nom; a.total += pts; a.sem += pts
  atheriaRenEcrire(server, e)
  var apres = atheriaRenNiveau(a.total)
  if (apres > avant) {
    atheriaHudRadioTous(server, 'avantpostes', 'passe au niveau ' + apres + ' de renommée.', a.nom)
    if (typeof atheriaAllianceIdentiteRafraichir === 'function') atheriaAllianceIdentiteRafraichir(server)
  }
}

function atheriaRenommeeJoueur(p, raison, fois) {
  if (typeof atheriaAlliance !== 'function' || atheriaAllianceSeule(p)) return
  var a = atheriaAlliance(p)
  atheriaRenommee(p.server, a.id, a.nom, raison, fois)
}

function atheriaRenMembres(id) {
  return typeof atheriaApMembres === 'function' ? atheriaApMembres(id) : 1
}

// les membres d'une alliance (identifiants) ; [] si on ne sait pas
function atheriaAllianceMembresUuid(id) {
  var l = []
  try {
    var t = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api().getManager().getTeamByID(Java.loadClass('java.util.UUID').fromString(id))
    if (t.isPresent()) t.get().getMembers().forEach(u => l.push(String(u)))
  } catch (x) { }
  return l
}

function atheriaRenClassement(e) {
  return Object.keys(e.al).filter(id => e.al[id].sem > 0)
    .map(id => ({ id: id, nom: e.al[id].nom, sem: e.al[id].sem, score: e.al[id].sem / Math.sqrt(atheriaRenMembres(id)) }))
    .sort((a, b) => b.score - a.score)
}

function atheriaRenRivales(e, a, b) {
  var now = Date.now()
  return e.rivales.some(r => r.fin > now && ((r.a == a && r.b == b) || (r.a == b && r.b == a)))
}

function atheriaRenDeclarerRivalite(server, a, b, raison) {
  if (!a || !b || a == b) return
  var e = atheriaRenEtat(server), now = Date.now()
  e.rivales = e.rivales.filter(r => r.fin > now)
  var r = e.rivales.filter(x => (x.a == a.id && x.b == b.id) || (x.a == b.id && x.b == a.id))[0]
  if (r) { r.fin = now + RENOMMEE.rivalite.duree; atheriaRenEcrire(server, e); return }
  e.rivales.push({ a: a.id, an: a.nom, b: b.id, bn: b.nom, fin: now + RENOMMEE.rivalite.duree })
  atheriaRenEcrire(server, e)
  atheriaHudRadioTous(server, 'avantpostes', 'et ' + b.nom + ' sont rivales pour 3 jours (' + raison + '). Chaque adversaire abattu compte.', a.nom)
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:crossbow', a.nom + ' et ' + b.nom + ' sont devenues rivales.', 'rouge')
}

// lundi : podium de la semaine, puis remise à zéro des points de la semaine
function atheriaRenLundi(server) {
  var e = atheriaRenEtat(server), w = atheriaRenSemaine()
  if (e.semaine == w) return
  var podium = atheriaRenClassement(e).filter(x => x.sem >= RENOMMEE.podiumMin).slice(0, 3)
  e.dernier = podium.map((x, i) => [x.nom, x.sem])
  if (podium.length) {
    atheriaHudRadioTous(server, 'avantpostes', 'Classement des alliances de la semaine : ' + podium.map((x, i) => (i + 1) + '. ' + x.nom + ' (' + x.sem + ' pts)').join(', ') + '.', 'Podium')
    if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:gold_ingot', 'Alliance de la semaine : ' + podium[0].nom + '.', 'or')
    podium.forEach((x, i) => {
      // chaque membre DU JOUR DU PODIUM touche sa part à sa prochaine connexion (gardée 14 jours)
      e.al[x.id].prime = { bons: RENOMMEE.podium[i], place: i + 1, payes: [], membres: atheriaAllianceMembresUuid(x.id), jusqu: Date.now() + 14 * 86400000 }
    })
  }
  Object.keys(e.al).forEach(id => e.al[id].sem = 0)
  e.vus = {}; e.abattus = {}
  e.semaine = w
  atheriaRenEcrire(server, e)
  server.players.forEach(p => atheriaRenPayerPodium(p))
}

function atheriaRenPayerPodium(p) {
  if (typeof atheriaAlliance !== 'function') return
  var server = p.server, e = atheriaRenEtat(server), a = atheriaAlliance(p), x = e.al[a.id]
  if (!x || !x.prime || x.prime.jusqu < Date.now() || x.prime.payes.indexOf(String(p.uuid)) >= 0) return
  if (x.prime.membres && x.prime.membres.indexOf(String(p.uuid)) < 0) return
  x.prime.payes.push(String(p.uuid))
  atheriaRenEcrire(server, e)
  if (typeof atheriaEcoDonner === 'function') atheriaEcoDonner(p, x.prime.bons, 'alliance_podium')
  atheriaHudBanniere(p, 'fin', 'Classement des alliances', x.prime.place + (x.prime.place == 1 ? 're' : 'e') + ' place', x.nom + ' finit sur le podium de la semaine : ' + x.prime.bons + ' bons CAF pour toi.')
}

// le tableau de l'alliance (mod atheria_hud) ; un joueur seul y voit ses avantages et comment en créer une
function atheriaRenMontrer(p) {
  var server = p.server, e = atheriaRenEtat(server), now = Date.now()
  var seul = atheriaAllianceSeule(p), a = atheriaAlliance(p)
  var cl = atheriaRenClassement(e)
  var couleur = id => typeof atheriaAllianceCouleur === 'function' && atheriaAllianceGroupe(id) ? atheriaAllianceCouleur(server, id).rvb : 0xB9B4A8
  var d = {
    seul: seul ? 1 : 0, nom: a.nom, couleur: seul ? 0xB9B4A8 : couleur(a.id), seuils: RENOMMEE.niveaux, podium: RENOMMEE.podium, podiumMin: RENOMMEE.podiumMin,
    classement: cl.slice(0, 6).map(c => [c.nom, c.sem, Math.round(c.score * 10) / 10, couleur(c.id), c.id == a.id ? 1 : 0]),
    dernier: e.dernier || [],
    // [raison, points]
    bareme: [['Caisse verte ouverte', 2], ['Caisse rouge ouverte', 5], ['Caisse noire ouverte', 8], ['Butin noir ramené au district', 5], ['Avant-poste pris', 5],
      ['Heure tenue, un membre connecté', 1], ['Raid repoussé à la base', 3], ['Attaque d\'avant-poste repoussée', 3], ['Contrat d\'alliance rempli', 5], ['Rival abattu', 2]]
  }
  if (!seul) {
    var x = e.al[a.id] || { total: 0, sem: 0 }
    d.niveau = atheriaRenNiveau(x.total); d.total = x.total; d.sem = x.sem
    d.place = cl.findIndex(c => c.id == a.id) + 1; d.sur = cl.length
    d.rivales = e.rivales.filter(r => r.fin > now && (r.a == a.id || r.b == a.id)).map(r => [r.a == a.id ? r.bn : r.an, Math.ceil((r.fin - now) / 3600000), couleur(r.a == a.id ? r.b : r.a)])
    // membres : [nom, connecté]
    d.membres = []
    var enLigne = {}
    server.players.forEach(q => { if (atheriaAlliance(q).id == a.id) enLigne[String(q.uuid)] = String(q.username) })
    atheriaAllianceMembresUuid(a.id).forEach(u => {
      var nom = enLigne[u]
      if (!nom) { try { var pr = server.getProfileCache().get(Java.loadClass('java.util.UUID').fromString(u)); if (pr.isPresent()) nom = String(pr.get().getName()) } catch (z) { } }
      d.membres.push([nom || '?', enLigne[u] ? 1 : 0])
    })
    if (!d.membres.length) Object.keys(enLigne).forEach(u => d.membres.push([enLigne[u], 1]))
    d.avantpostes = typeof AP !== 'undefined' ? AP.lieux.filter(l => atheriaApEtat(server)[l[0]].tenu == a.id).map(l => [l[0] == 'total' ? 'Station Total' : l[1], AP.avantages[l[4]].court]) : []
    d.maxAp = typeof AP !== 'undefined' ? AP.maxParAlliance : 2
    // tir allié (réglé par le chef) : état, et si ce joueur peut le changer
    d.tir = typeof atheriaAllianceTirAllie === 'function' && atheriaAllianceTirAllie(server, a.id) ? 1 : 0
    d.chef = 0
    try { var tm = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api().getManager().getTeamForPlayerID(p.uuid); d.chef = tm.isPresent() && String(tm.get().getOwner()) == String(p.uuid) ? 1 : 0 } catch (z) { }
    // contrats de la semaine (atheria_alliances_objectifs.js) : [texte, avancée, objectif, rempli]
    d.contrats = []
    try {
      var eq = typeof atheriaAllianceEquipe === 'function' ? atheriaAllianceEquipe(p) : null
      if (eq && eq.membres.length >= 2) {
        var ao = atheriaAoLire(server), f = atheriaAoFiche(ao, eq)
        atheriaAoEcrire(server, ao)
        d.contrats = f.c.map(c => [atheriaAoTexte(c), c.n, c.but, c.fini ? 1 : 0])
        d.bonsContrat = ALLIANCE_OBJ.bons
      }
    } catch (z) { }
  }
  atheriaHud(p, { t: 'ecran', genre: 'alliance', json: JSON.stringify(d) })
  return 1
}

// adversaire abattu : rivalité après 3 dans la journée ; 2 points par rival abattu.
// L'auteur vient du registre des coups : avec First Aid la mort d'un joueur mis à terre n'a plus d'auteur.
EntityEvents.death('minecraft:player', event => {
  try {
    var v = event.entity, server = v.server
    if (typeof atheriaAlliance !== 'function' || typeof atheriaCombatCredit !== 'function') return
    var credit = atheriaCombatCredit(v, event.source)
    if (!credit.parts.length || !atheriaCombatUneFois(credit, 'renommee')) return
    var k = server.getPlayerList().getPlayerByName(credit.parts[0][0])
    if (!k || String(k.uuid) == String(v.uuid)) return
    var ak = atheriaAlliance(k), av = atheriaAlliance(v)
    if (ak.id == av.id || (typeof atheriaMemeAlliance === 'function' && atheriaMemeAlliance(k, v))) return
    if (atheriaAllianceSeule(k) || atheriaAllianceSeule(v)) return
    var e = atheriaRenEtat(server), jour = atheriaRenJour()
    if (atheriaRenRivales(e, ak.id, av.id)) {
      // pas de points à la chaîne : une même victime une fois par jour, 3 rivaux comptés par jour et par rivalité
      var cv = ak.id + '>' + String(v.uuid), cj = ak.id + '>' + av.id + '#'
      if (e.vus[cv] == jour) return
      var compte = e.vus[cj]
      if (!compte || compte.j != jour) compte = e.vus[cj] = { j: jour, n: 0 }
      if (compte.n >= RENOMMEE.rivalite.parJour) return
      compte.n++
      e.vus[cv] = jour
      atheriaRenEcrire(server, e)
      atheriaRenommee(server, ak.id, ak.nom, 'rivalite', 1)
      return
    }
    var cle = ak.id + '>' + av.id
    var c = e.abattus[cle]
    if (!c || c.j != jour) c = e.abattus[cle] = { j: jour, n: 0 }
    c.n++
    atheriaRenEcrire(server, e)
    if (c.n >= RENOMMEE.rivalite.abattus) atheriaRenDeclarerRivalite(server, ak, av, '3 des leurs abattus aujourd\'hui')
  } catch (x) { console.warn('[Atheria renommée] ' + x) }
})
RENOMMEE.points.rivalite = RENOMMEE.rivalite.points

PlayerEvents.loggedIn(event => {
  var p = event.player
  p.server.scheduleInTicks(200, () => { var q = p.server.getPlayerList().getPlayer(p.uuid); if (q) atheriaRenPayerPodium(q) })
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 1200 != 91) return
  atheriaRenLundi(server)
})

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('alliance').executes(ctx => ctx.source.player ? atheriaRenMontrer(ctx.source.player) : 0))
})
