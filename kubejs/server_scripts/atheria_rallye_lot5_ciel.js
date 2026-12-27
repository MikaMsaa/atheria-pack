// Atheria - rallye de la RN1, lot 5 : le ciel (inscrit par RAL_LOTS.ciel, socle de atheria_live_rallye.js).
// La course part en fin d'après-midi et finit au soleil couchant, le podium se joue entre chien et loup : ses fusées, ses
// colonnes de lumière et ses torches se voient. Sans ce lot, l'épreuve se courait à l'heure qu'il était dans le jeu
// (journée de 15 min, nuit de 10 min) : 2 fois sur 5 la nuit, route noire et décors invisibles (vu sur un vrai jeu, 25/12).
// L'heure avance toujours, jamais en arrière : lancé la nuit, le rallye voit passer l'aube et la journée pendant le
// paddock (1 minute au plus). atheria_cycle.js laisse faire tant que atheriaRallyeHeure() est vrai ; l'épreuve finie, la
// nuit tombe au rythme habituel. État : RAL.ciel, 2 nombres, repris tels quels après un /reload.

var RLCIEL = {
  depart: 10500,      // paddock et feu vert
  arrivee: 12500,     // la voiture de tête à Coconi : le soleil touche l'horizon
  podium: 13000,      // fin de la cérémonie
  pas: 300,           // avance au plus par seconde (une nuit entière en 1 minute)
  pasPodium: 12       // pendant la cérémonie : du soleil couchant à la nuit en 40 s
}

// vrai tant que le rallye règle lui-même l'heure (lu par atheria_cycle.js)
function atheriaRallyeHeure() { return !!(RAL.on && RAL.ciel && !(RAL.lotsCoupes && RAL.lotsCoupes.ciel)) }

RAL_LOTS.ciel = {
  // j : minuit du jour de la course ; h : l'heure, négative tant que la nuit d'avant n'est pas passée
  debut: ctx => {
    var t = ctx.server.overworld().getDayTime(), h = t % 24000, demain = h > RLCIEL.arrivee - 1000
    RAL.ciel = { j: t - h + (demain ? 24000 : 0), h: demain ? h - 24000 : h }
  },
  seconde: (ctx, s) => {
    var c = RAL.ciel, cible = RLCIEL.depart, pas = RLCIEL.pas
    if (!c) return
    if (RAL.phase == 'course') {
      var fin = ralTrace().arrivee, tete = 0
      RAL.voitures.forEach(q => { if (q.membres.length && !q.abandon) tete = Math.max(tete, q.fini ? fin : q.idx) })
      cible += (RLCIEL.arrivee - RLCIEL.depart) * Math.min(1, tete / fin)
    } else if (RAL.phase == 'podium') { cible = RLCIEL.podium; pas = RLCIEL.pasPodium }
    if (cible > c.h) c.h = Math.floor(Math.min(cible, c.h + pas))
    var t = c.j + c.h
    // avant l'ouverture de la saison, on reste au jour 1 (atheria_cycle.js)
    if (typeof cycleBoucle === 'function' && cycleBoucle()) t = t % 24000
    var level = ctx.server.overworld()
    if (level.getDayTime() != t) level.setDayTime(t)
  }
}
