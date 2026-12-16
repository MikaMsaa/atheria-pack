// Atheria - cote de combat : LES RÈGLES, sans aucun accès au jeu (Mika 15/12 : « le revérifier, trouver ses défauts,
// anticiper toutes les situations, équilibrer parfaitement, personne trop avantagé ni trop désavantagé »).
// Ce fichier ne contient que des calculs : atheria_honneur_traque.js s'en sert en jeu, et le simulateur de saison
// (/mnt/project-files/modpack/outils/simulation-cote/simuler.js) charge exactement le même fichier pour vérifier
// l'équilibrage sur 10 joueurs types pendant 5 semaines.
//
// LA COTE EN SIX RÈGLES
// 1. Tout le monde part à 1000. Une élimination valide fait monter le vainqueur et descendre le vaincu, selon l'écart :
//    battre plus fort que soi rapporte beaucoup, battre plus faible presque rien (formule Elo, gain = K × (1 − attendu)).
//    K = 60 pendant ses 4 premiers combats (on trouve vite sa place), 40 ensuite, 24 au-dessus de 1300. Ces valeurs sont
//    fortes exprès : sur un serveur de 10 joueurs il y a peu de combats, chacun doit compter (à forces égales : +20).
// 2. Ce que le vainqueur gagne, le vaincu le perd (jamais sous 800) : s'échanger des éliminations entre amis ne
//    rapporte donc rien. Deux exceptions, toujours en faveur du vaincu : le bonus de rang n'est repris qu'à moitié, et
//    le vaincu perd selon SON coefficient K s'il est plus bas (battu par un joueur en rodage, il perd comme contre un
//    joueur installé : 1204 battu par un débutant à 1010 perd 45 et non 60).
// 3. LES DERNIERS NE RAPPORTENT RIEN ET NE PERDENT RIEN : sous 900, ou dans le dernier tiers du classement quand il est
//    sous 1000 (à partir de 6 joueurs classés). Un joueur qui ne se bat pas perd donc quelques points une ou deux fois,
//    puis s'acharner sur lui ne sert plus à rien.
// 4. À PLUSIEURS, ON PARTAGE : le gain total est réduit (×0,7 à deux, ×0,5 à trois, ×0,4 à quatre) puis réparti selon
//    les dégâts de chacun, et le vaincu perd d'autant moins. SEUL CONTRE PLUSIEURS et vainqueur : gain ×1,5.
// 5. Même adversaire le même jour : la 2e élimination compte moitié, la 3e et les suivantes plus du tout. Le bonus de
//    rang (+30 / +20 / +10 pour avoir abattu le 1er, 2e ou 3e) ne se prend qu'une fois par semaine sur le même joueur.
// 6. Absent plus de 7 jours : la cote revient doucement vers 1000 (2 % de l'écart par jour). Un joueur au-dessus de
//    1050 qui ne s'expose plus du tout (ni combat ni révélation tenue en 3 jours) voit la sienne s'user de 5 % par jour.
// Simulation (20 saisons de 5 semaines, 10 joueurs types). À 3 combats par jour sur le serveur : premier traqué vers
// le 6e jour, cotes entre 972 et 1151 en fin de saison, le joueur pacifique finit vers 979, 211 bons de primes par
// semaine pour tout le serveur. À 1 combat par jour : premier traqué vers le 12e jour, 90 bons par semaine.
var COTE = {
  depart: 1000, plancher: 800, bas: 900, topMin: 1050, provisoire: 4,
  actifMs: 7 * 86400 * 1000,
  k: function (c) { return c.n < COTE.provisoire ? 60 : (c.c > 1300 ? 24 : 40) },
  perteVictime: 1, perteBonus: 0.5,
  bonusRang: [30, 20, 10],
  groupe: [1, 0.7, 0.5, 0.4], partMin: 0.15,
  seulContre: 1.5, defenseMin: 8,
  declin: 0.02, usure: 0.05, usureMs: 3 * 86400 * 1000,
  // paliers affichés (nom, seuil) : un mot parle plus qu'un nombre
  paliers: [[0, 'Épargné'], [900, 'Rescapé'], [1000, 'Survivant'], [1050, 'Combattant'], [1100, 'Chasseur'], [1150, 'Traqueur'], [1200, 'Prédateur'], [1300, 'Légende de l\'île']]
}

function atheriaCoteDe(e, nom) {
  var x = e.j[nom]
  if (!x) x = e.j[nom] = { c: COTE.depart, n: 0, vu: 0 }
  return x
}

function atheriaCoteAttendu(moi, lui) { return 1 / (1 + Math.pow(10, (lui - moi) / 400)) }

// [palier (0..7), nom, seuil, seuil suivant ou 0]
function atheriaCotePalier(c) {
  var i = 0
  for (var k = 0; k < COTE.paliers.length; k++) if (c >= COTE.paliers[k][0]) i = k
  return [i, COTE.paliers[i][1], COTE.paliers[i][0], i + 1 < COTE.paliers.length ? COTE.paliers[i + 1][0] : 0]
}

// classement : [[nom, fiche], ...] du plus fort au plus faible ; à égalité, celui qui a le plus combattu, puis le nom
function atheriaCoteClasser(e) {
  return Object.keys(e.j).map(function (n) { return [n, e.j[n]] }).sort(function (a, b) {
    return (b[1].c - a[1].c) || ((b[1].n || 0) - (a[1].n || 0)) || (a[0] < b[0] ? -1 : 1)
  })
}

// les joueurs qui comptent pour « le bas du classement » : vus dans les 7 derniers jours
function atheriaCoteActifs(e, now) {
  return atheriaCoteClasser(e).filter(function (x) { return now - (x[1].vu || 0) < COTE.actifMs })
}

// le top 3 traqué : cote ≥ 1050, cote confirmée, actif
function atheriaCoteTop(e, now) {
  return atheriaCoteActifs(e, now).filter(function (x) { return x[1].c >= COTE.topMin && x[1].n >= COTE.provisoire }).slice(0, 3).map(function (x) { return x[0] })
}

// vrai si cette victime ne rapporte rien et ne perd rien
function atheriaCoteSansValeur(e, nom, now) {
  var x = e.j[nom]
  if (!x) return false
  if (x.c < COTE.bas) return true
  if (x.c >= COTE.depart) return false
  var cl = atheriaCoteActifs(e, now), i = -1
  for (var k = 0; k < cl.length; k++) if (cl[k][0] == nom) i = k
  return cl.length >= 6 && i >= Math.ceil(cl.length * 2 / 3)
}

// Une élimination. tueurs = [[nom, part des dégâts], ...] (le premier est celui à qui elle revient), parts de somme 1.
// o = { jour, semaine, rang (rang de traqué de la victime, −1 sinon), seul (vainqueur seul contre plusieurs),
//       defense (un traqué révélé abat son chasseur) }
// Rend { valide, raison, gains: {nom: n}, bonus: {nom: n}, perte, facteur } et modifie e.
function atheriaCoteElimination(e, now, tueurs, victime, o) {
  var r = { valide: false, raison: '', gains: {}, bonus: {}, perte: 0, facteur: 1 }
  if (!e.rep || e.rep.jour != o.jour) e.rep = { jour: o.jour }
  if (!e.pris || e.pris.semaine != o.semaine) e.pris = { semaine: o.semaine }
  if (atheriaCoteSansValeur(e, victime, now)) { r.raison = 'bas'; return r }
  var cv = atheriaCoteDe(e, victime), N = Math.min(tueurs.length, COTE.groupe.length), f = COTE.groupe[N - 1]
  var pourPerte = 0, compte = 0
  r.facteur = f
  tueurs.slice(0, N).forEach(function (t) {
    var nom = t[0], part = t[1], ck = atheriaCoteDe(e, nom), paire = nom + '|' + victime
    var fois = (e.rep[paire] || 0) + 1
    e.rep[paire] = fois
    var fr = fois == 1 ? 1 : fois == 2 ? 0.5 : 0
    r.gains[nom] = 0; r.bonus[nom] = 0
    if (fr == 0) return
    compte++
    var g = COTE.k(ck) * (1 - atheriaCoteAttendu(ck.c, cv.c)) * f * part * fr, b = 0
    if (o.rang >= 0 && !e.pris[paire]) { b = COTE.bonusRang[o.rang] * f * part * fr; e.pris[paire] = 1 }
    // la victime perd selon SON coefficient s'il est plus bas : une cote installée ne s'effondre pas parce que son
    // vainqueur est en rodage (K 60). Le surplus du rodage est un coup de pouce, limité aux 4 premiers combats.
    var gv = Math.min(COTE.k(ck), COTE.k(cv)) * (1 - atheriaCoteAttendu(ck.c, cv.c)) * f * part * fr
    pourPerte += gv * COTE.perteVictime + b * COTE.perteBonus
    if (o.seul && N == 1) g *= COTE.seulContre
    if (o.defense && N == 1) g = Math.max(g, COTE.defenseMin * fr)
    r.gains[nom] = Math.round(g + b) | 0
    r.bonus[nom] = Math.round(b) | 0
  })
  if (!compte) { r.raison = 'repete'; return r }
  r.valide = true
  r.perte = Math.max(0, Math.round(Math.min(cv.c - COTE.plancher, pourPerte))) | 0
  tueurs.slice(0, N).forEach(function (t) {
    var ck = atheriaCoteDe(e, t[0])
    if (!r.gains[t[0]] && e.rep[t[0] + '|' + victime] > 2) return
    ck.c = (ck.c + r.gains[t[0]]) | 0
    ck.n = (ck.n | 0) + 1; ck.v = (ck.v | 0) + 1; ck.vu = now; ck.expo = now
    if (ck.c > (ck.max | 0)) ck.max = ck.c
  })
  cv.c = (cv.c - r.perte) | 0
  cv.n = (cv.n | 0) + 1; cv.d = (cv.d | 0) + 1; cv.vu = now; cv.expo = now
  return r
}

// une fois par jour : retour des absents vers 1000, usure des cotes hautes qui ne s'exposent plus
function atheriaCoteJour(e, now) {
  Object.keys(e.j).forEach(function (n) {
    var x = e.j[n]
    if (now - (x.vu || 0) > COTE.actifMs) x.c = Math.round(COTE.depart + (x.c - COTE.depart) * (1 - COTE.declin)) | 0
    else if (x.c >= COTE.topMin && now - (x.expo || 0) > COTE.usureMs) x.c = Math.round(COTE.depart + (x.c - COTE.depart) * (1 - COTE.usure)) | 0
  })
}

// À qui revient une élimination ? degats = { nom: points de dégâts portés à la victime dans la fenêtre },
// camp = nom -> identifiant d'alliance ('' = seul). Le camp qui a fait le plus de dégâts l'emporte ; dans ce camp, ceux
// qui ont porté au moins 15 % des dégâts du camp se partagent le gain, le premier étant celui qui en a fait le plus.
// Rend [[nom, part], ...] (vide si personne).
function atheriaCoteParts(degats, camp) {
  var camps = {}, noms = Object.keys(degats).filter(function (n) { return degats[n] > 0 })
  if (!noms.length) return []
  noms.forEach(function (n) { var c = camp(n) || ('seul:' + n); camps[c] = (camps[c] || 0) + degats[n] })
  var meilleur = Object.keys(camps).sort(function (a, b) { return camps[b] - camps[a] || (a < b ? -1 : 1) })[0]
  var membres = noms.filter(function (n) { return (camp(n) || ('seul:' + n)) == meilleur })
    .filter(function (n) { return degats[n] >= camps[meilleur] * COTE.partMin })
    .sort(function (a, b) { return degats[b] - degats[a] || (a < b ? -1 : 1) }).slice(0, COTE.groupe.length)
  var somme = 0
  membres.forEach(function (n) { somme += degats[n] })
  return membres.map(function (n) { return [n, degats[n] / somme] })
}
