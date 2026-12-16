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
// /alliance : le carnet de ton alliance (niveau, points, place, rivales).
var RENOMMEE = {
  fuseau: 4,
  niveaux: [0, 30, 80, 160, 300],
  podium: [20, 12, 6],
  rivalite: { duree: 3 * 24 * 3600 * 1000, abattus: 3, points: 2 },
  points: { largage_vert: 2, largage_rouge: 5, largage_noir: 8, livraison_noire: 5, avantposte_pris: 5, avantposte_heure: 1, raid: 3, avantposte_defense: 3, contrat: 5 }
}

function atheriaRenSemaine() {
  // lundi 00:00 heure de La Réunion = début de semaine
  var ms = Date.now() + RENOMMEE.fuseau * 3600 * 1000
  return Math.floor((ms / 86400000 + 3) / 7)
}

function atheriaRenEtat(server) {
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_renommee') || '')) } catch (x) { e = null }
  if (!e) e = { semaine: atheriaRenSemaine(), al: {}, rivales: [], abattus: {} }
  return e
}

function atheriaRenEcrire(server, e) { server.persistentData.putString('atheria_renommee', JSON.stringify(e)) }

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
  var podium = atheriaRenClassement(e).slice(0, 3)
  if (podium.length) {
    atheriaHudRadioTous(server, 'avantpostes', 'Classement des alliances de la semaine : ' + podium.map((x, i) => (i + 1) + '. ' + x.nom + ' (' + x.sem + ' pts)').join(', ') + '.', 'Podium')
    podium.forEach((x, i) => {
      // chaque membre touche sa part à sa prochaine connexion (gardée 14 jours)
      e.al[x.id].prime = { bons: RENOMMEE.podium[i], place: i + 1, payes: [], jusqu: Date.now() + 14 * 86400000 }
    })
  }
  Object.keys(e.al).forEach(id => e.al[id].sem = 0)
  e.semaine = w
  atheriaRenEcrire(server, e)
  server.players.forEach(p => atheriaRenPayerPodium(p))
}

function atheriaRenPayerPodium(p) {
  if (typeof atheriaAlliance !== 'function') return
  var server = p.server, e = atheriaRenEtat(server), a = atheriaAlliance(p), x = e.al[a.id]
  if (!x || !x.prime || x.prime.jusqu < Date.now() || x.prime.payes.indexOf(String(p.uuid)) >= 0) return
  x.prime.payes.push(String(p.uuid))
  atheriaRenEcrire(server, e)
  if (typeof atheriaEcoDonner === 'function') atheriaEcoDonner(p, x.prime.bons, 'alliance_podium')
  atheriaHudBanniere(p, 'fin', 'Classement des alliances', x.prime.place + (x.prime.place == 1 ? 're' : 'e') + ' place', x.nom + ' finit sur le podium de la semaine : ' + x.prime.bons + ' bons CAF pour toi.')
}

function atheriaRenMontrer(p) {
  var server = p.server, e = atheriaRenEtat(server)
  if (atheriaAllianceSeule(p)) {
    atheriaHudNoteDemandee(p, 'Seul', 'Tu n\'as pas d\'alliance.\nAvantages des joueurs seuls :\ncaisse de largage ouverte en 45 s,\nraids de ta base payés 25 % de plus.', '')
    return 1
  }
  var a = atheriaAlliance(p), x = e.al[a.id] || { total: 0, sem: 0 }, cl = atheriaRenClassement(e)
  var place = cl.findIndex(c => c.id == a.id)
  var now = Date.now(), riv = e.rivales.filter(r => r.fin > now && (r.a == a.id || r.b == a.id)).map(r => r.a == a.id ? r.bn : r.an)
  var lignes = [
    'Niveau ' + atheriaRenNiveau(x.total) + ' (' + x.total + ' points en tout).',
    'Cette semaine : ' + x.sem + ' points' + (place >= 0 ? ', ' + (place + 1) + (place == 0 ? 're' : 'e') + ' sur ' + cl.length : '') + '.',
    riv.length ? 'Rivales : ' + riv.join(', ') + '.' : 'Aucune rivale.',
    'Points : largages, avant-postes, raids, contrats.'
  ]
  atheriaHudNoteDemandee(p, a.nom, lignes.join('\n'), 'niv. ' + atheriaRenNiveau(x.total))
  return 1
}

// adversaire abattu : rivalité après 3 dans la journée ; 2 points par rival abattu
EntityEvents.death('minecraft:player', event => {
  try {
    var v = event.entity, src = event.source, k = src ? src.player : null
    if (!k || !k.isPlayer() || k.uuid.equals(v.uuid) || typeof atheriaAlliance !== 'function') return
    if (typeof atheriaZoneSure == 'function' && atheriaZoneSure(v.level, v.x, v.z) != null) return
    var ak = atheriaAlliance(k), av = atheriaAlliance(v)
    if (ak.id == av.id) return
    var server = k.server, e = atheriaRenEtat(server)
    if (atheriaRenRivales(e, ak.id, av.id)) { atheriaRenommee(server, ak.id, ak.nom, 'rivalite', 1); return }
    var jour = Math.floor((Date.now() + RENOMMEE.fuseau * 3600000) / 86400000), cle = ak.id + '>' + av.id
    var c = e.abattus[cle]
    if (!c || c.j != jour) c = e.abattus[cle] = { j: jour, n: 0 }
    c.n++
    atheriaRenEcrire(server, e)
    if (c.n >= RENOMMEE.rivalite.abattus && !atheriaAllianceSeule(k) && !atheriaAllianceSeule(v)) atheriaRenDeclarerRivalite(server, ak, av, 'trois des leurs abattus aujourd\'hui')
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
