// Atheria - règles du marché vivant, en fonctions pures (aucun appel au jeu) : le même fichier est chargé par le serveur et
// par le simulateur (/mnt/project-files/economie/outil/simuler_marche.js), qui rejoue des semaines de ventes et vérifie
// qu'aucune manœuvre ne rapporte. Revue du 16/12 (Mika : « tous les critères les plus élevés en termes d'exigence »).
//
// CE QUE LA REVUE A CHANGÉ
//  1. LE COURS NE SE MANIPULE PLUS. Avant, deux joueurs qui se vendaient le même objet en boucle amenaient son cours à
//     3 fois (ou à la moitié de) sa valeur en quelques minutes, et tous les prix d'Eniy suivaient. Maintenant :
//     - une vente entre alliés (ou anciens alliés de moins de 7 jours) ne compte pas pour le cours ;
//     - entre deux mêmes joueurs, une seule vente par objet et par jour compte, quatre ventes par jour en tout, et chaque
//       répétition du même objet dans la semaine pèse deux fois moins que la précédente ;
//     - une vente ne déplace pas le cours de plus de 5 %, et le cours ne bouge pas de plus de 15 % par jour : il faut
//       plusieurs acheteurs et vendeurs différents pour le faire bouger vraiment ;
//     - le cours revient de lui-même vers la valeur de référence (3 % de l'écart par jour, 12 % après 4 jours sans vente) ;
//     - un objet sans valeur de référence n'a un cours qu'après 3 ventes comptées, et Eniy ne le rachète pas.
//  2. LE COURS EST EN BONS « CONSTANTS » : le prix payé est divisé par l'indice de la monnaie avant d'être retenu, sinon
//     l'abondance de bons était comptée deux fois dans les prix d'Eniy (dans le cours, puis dans l'indice).
//  3. L'INDICE DE LA MONNAIE vient de la MÉDIANE des soldes (un seul joueur très riche ne renchérit plus tout pour les
//     autres) et ne fait jamais monter ce qu'Eniy paie à la brocante (sinon plus il y a de bons, plus il en distribue).
//  4. LE PRIX D'ENIY RESTE DANS UN COULOIR : entre 0,6 et 2,2 fois son prix normal, tous effets cumulés (cours, semaine,
//     stock, demande, monnaie). Avant, les effets se multipliaient sans limite (jusqu'à 10 fois le prix).
//  5. ENIY APPREND : un article parti en entier revient lundi en plus grand nombre ET un peu plus cher ; un article boudé
//     revient en plus petit nombre et un peu moins cher. Réassort le jeudi soir de ce qui est presque épuisé.
//  6. LA BROCANTE ne paie jamais plus de 45 % du prix auquel Eniy vend le même objet neuf.
var ECOR = {
  ema: 0.3,                 // poids d'une vente comptée dans le cours
  bornes: [0.5, 3],         // le cours reste entre 0,5 et 3 fois la valeur de référence
  confiance: 3,             // ventes comptées avant qu'un objet sans valeur de référence ait un cours
  venteMax: 0.05,           // ce qu'une seule vente peut déplacer
  jourMax: 0.15,            // variation maximale du cours en un jour
  rappel: { parJour: 0.03, apres: 4, ensuite: 0.12 },   // retour vers la valeur de référence
  paire: { memeObjet: 1, tout: 4, fenetre: 7 },
  // ce que pèse une vente selon d'où elle vient : la brocante n'est pas un prix libre (c'est Eniy qui le fixe)
  poids: { tableau: 1, demande: 1, brocante: 0.35, brocante_achat: 0.5, op: 1 },
  tendanceJours: 3,
  monnaie: { ref: 150, min: 0.85, max: 1.6, joueurs: 3 },
  eniy: { marge: 1.35, couloir: [0.6, 2.2], semaine: [0.85, 0.30], rarete: 0.5, promo: 0.6, marchandage: 0.9,
    stock: [0.5, 2], demande: [0.85, 1.3], reassort: { seuil: 0.75, part: 0.4, jour: 3.75 } },
  brocante: { rachat: 0.40, revente: 1.15, partDuNeuf: 0.45, minUnite: 0.05 }
}

ECOR.borner = function (v, a, b) { return Math.max(a, Math.min(b, v)) }

// ---------------------------------------------------------------- cours
// c = { m: estimation du marché (bons constants), n: ventes comptées, v: unités vendues, h: [[jour, cours]], j: jour de la
//       dernière vente comptée, o: cours à l'ouverture de ce jour-là }
ECOR.cours = function (c, ref, jour) {
  if (!c || !c.n) return ref > 0 ? ref : 0
  if (!(ref > 0)) return c.n >= ECOR.confiance ? c.m : 0
  var R = ECOR.rappel, age = Math.max(0, jour - (c.j === undefined ? jour : c.j))
  var reste = Math.pow(1 - R.parJour, Math.min(age, R.apres)) * Math.pow(1 - R.ensuite, Math.max(0, age - R.apres))
  return ECOR.borner(ref + (c.m - ref) * reste, ref * ECOR.bornes[0], ref * ECOR.bornes[1])
}
// une vente comptée : unite = prix d'une unité en bons constants, n = unités, poids = ECOR.poids[source] × ECOR.compte()
ECOR.noter = function (c, ref, unite, n, jour, poids) {
  if (!(unite > 0) || !(poids > 0)) return ECOR.cours(c, ref, jour)
  var depart = c.n ? ECOR.cours(c, ref, jour) : (ref > 0 ? ref : unite)
  if (!(depart > 0)) depart = c.m > 0 ? c.m : unite            // objet sans référence, moins de 3 ventes
  if (c.j !== jour || !(c.o > 0)) c.o = depart                 // cours à l'ouverture du jour
  c.j = jour
  // une vente absurde (cadeau, prix d'ami) pèse peu : on borne ce qu'elle apporte
  var u = ref > 0 ? ECOR.borner(unite, ref * 0.25, ref * 4) : ECOR.borner(unite, depart * 0.5, depart * 2)
  var pas = (u - depart) * ECOR.ema * Math.min(1, Math.sqrt(Math.max(1, n)) / 2 + 0.5)
  pas = ECOR.borner(pas, -depart * ECOR.venteMax, depart * ECOR.venteMax) * Math.min(1, poids)
  var m = ECOR.borner(depart + pas, c.o * (1 - ECOR.jourMax), c.o * (1 + ECOR.jourMax))
  if (ref > 0) m = ECOR.borner(m, ref * ECOR.bornes[0], ref * ECOR.bornes[1])
  c.m = m
  c.n = (c.n || 0) + 1
  return ECOR.cours(c, ref, jour)
}
// ce que pèse cette vente pour le cours : 0 (ne compte pas) à 1. reg = { j: jour, t: {}, k: {} }
// a, b : les deux joueurs (ou « eniy ») ; lies : alliés ou anciens alliés
ECOR.compte = function (reg, a, b, cle, jour, lies) {
  if (lies || !a || !b || a == b) return 0
  if (!reg.k) reg.k = {}
  if (reg.j !== jour) {
    reg.j = jour; reg.t = {}
    Object.keys(reg.k).forEach(function (x) {
      reg.k[x] = reg.k[x].filter(function (d) { return d > jour - ECOR.paire.fenetre })
      if (!reg.k[x].length) delete reg.k[x]
    })
  }
  if (!reg.t) reg.t = {}
  var p = a < b ? a + '|' + b : b + '|' + a, ko = p + '|' + cle, l = reg.k[ko] || []
  if (l.length && l[l.length - 1] == jour) return 0                        // même duo, même objet, déjà compté aujourd'hui
  if ((reg.t[p] || 0) >= ECOR.paire.tout) return 0                         // même duo, 4 ventes comptées aujourd'hui
  var poids = Math.pow(0.5, l.filter(function (d) { return d > jour - ECOR.paire.fenetre }).length)
  l.push(jour); reg.k[ko] = l
  reg.t[p] = (reg.t[p] || 0) + 1
  return poids
}
// -1 en baisse, 0 stable, 1 en hausse (±8 % sur 3 jours)
ECOR.tendance = function (c, cours, jour) {
  if (!c || !c.h || !c.h.length) return 0
  var avant = null
  c.h.forEach(function (x) { if (x[0] <= jour - ECOR.tendanceJours && (!avant || x[0] > avant[0])) avant = x })
  if (!avant) avant = c.h[0]
  var r = cours / Math.max(0.001, avant[1])
  return r > 1.08 ? 1 : r < 0.92 ? -1 : 0
}

// ---------------------------------------------------------------- indice de la monnaie
// soldes : les bons que porte chaque joueur actif (au moins 2 h de jeu, vu dans les 7 jours)
ECOR.indice = function (soldes) {
  if (!soldes || soldes.length < ECOR.monnaie.joueurs) return { v: 1, med: ECOR.monnaie.ref, n: soldes ? soldes.length : 0 }
  var l = soldes.slice().sort(function (a, b) { return a - b }), k = l.length
  var med = k % 2 ? l[(k - 1) / 2] : (l[k / 2 - 1] + l[k / 2]) / 2
  var v = Math.round(ECOR.borner(Math.sqrt(Math.max(1, med) / ECOR.monnaie.ref), ECOR.monnaie.min, ECOR.monnaie.max) * 100) / 100
  return { v: v, med: Math.round(med), n: k }
}

// ---------------------------------------------------------------- Eniy
// prix normal d'un lot : la valeur de référence (à défaut le cours), la taille du lot, la marge
ECOR.eniyNormal = function (ref, cours, n) { return (ref > 0 ? ref : cours) * n * ECOR.eniy.marge }
// o = { ref, cours, n (taille du lot), hasard (0 à 1, fixe pour la semaine), vendu, stock, demande (facteur appris),
//       indice, promo, marchandage, secours (prix écrit, si l'objet n'a ni valeur ni cours) }
ECOR.eniyPrix = function (o) {
  var E = ECOR.eniy, apres = (o.promo ? E.promo : 1) * (o.marchandage ? E.marchandage : 1)
  if (!(o.cours > 0)) return Math.max(1, Math.round((o.secours || 1) * (E.semaine[0] + o.hasard * E.semaine[1]) * apres))
  var normal = ECOR.eniyNormal(o.ref, o.cours, o.n)
  var brut = o.cours * o.n * E.marge * (E.semaine[0] + o.hasard * E.semaine[1])
    * (1 + E.rarete * Math.min(1, o.stock > 0 ? o.vendu / o.stock : 0)) * (o.demande || 1) * (o.indice || 1)
  brut = ECOR.borner(brut, normal * E.couloir[0], normal * E.couloir[1])
  return Math.max(1, Math.round(brut * apres))
}
// lundi : ce qu'Eniy retient de la semaine écoulée. f = facteur de stock, g = facteur de prix
ECOR.eniySemaine = function (f, g, vendu, stock) {
  var E = ECOR.eniy
  if (vendu >= stock) { f *= 1.2; g *= 1.08 }
  else if (vendu < stock * 0.25) { f *= 0.85; g *= 0.94 }
  else { f += (1 - f) * 0.2; g += (1 - g) * 0.2 }
  return { f: ECOR.borner(f, E.stock[0], E.stock[1]), g: ECOR.borner(g, E.demande[0], E.demande[1]) }
}
// jeudi soir : ce qui est presque épuisé revient en partie
ECOR.eniyReassort = function (vendu, stock) {
  var R = ECOR.eniy.reassort
  return vendu >= stock * R.seuil ? Math.max(1, Math.ceil(stock * R.part)) : 0
}

// ---------------------------------------------------------------- brocante
// ce qu'Eniy donne pour un lot d'occasion ; neuf = prix d'une unité neuve chez lui en ce moment (0 s'il ne la vend pas)
ECOR.brocanteRachat = function (cours, usure, n, indice, neuf) {
  var B = ECOR.brocante, prix = cours * usure * n * B.rachat * Math.min(1, indice || 1)
  if (neuf > 0) prix = Math.min(prix, neuf * usure * n * B.partDuNeuf)
  return Math.floor(prix + 1e-9)
}
ECOR.brocanteRevente = function (cours, usure, n, indice) {
  return Math.max(1, Math.ceil(cours * usure * n * ECOR.brocante.revente * (indice || 1) - 1e-9))
}
