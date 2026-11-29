// Atheria - pompes à essence des stations-service (Mika 29/11, visite de la carte : « les stations essence devraient avoir
// des pompes fonctionnelles »). Le fil carte a posé 51 pompes MTS (mts:fuelpump) vides dans 11 stations
// (modpack/audit/pompes-stations-20261129.csv). Ce script les remplit, sans casser la progression des véhicules :
//  - 4 000 mB par pompe au plus (les deux tiers d'une berline, un quart d'une ambulance) ;
//  - une pompe vidée se recharge de 1 000 mB par jour réel, jusqu'à ce plafond : le carburant reste rare ;
//  - essence partout, gazole sur 2 des 8 pompes des grandes stations (Handrema, Longoni, Mamoudzou nord).
// « gasoline » et « diesel » sont les noms de carburant internes à MTS (moteurs amci4, quad, fordfe428 et detroitdiesel).
// Le remplissage se fait quand la station est chargée (un joueur pas loin), vérifié toutes les 2 minutes.
// Pour les testeurs : /test pompe remplit la pompe la plus proche (atheria_test.js).
var POMPES = {
  plafond: 4000, parJour: 1000, periode: 2400,
  liste: [
  ['nord-ouest', -1606, 63, -5501, 'gasoline'],
  ['nord-ouest', -1604, 63, -5501, 'gasoline'],
  ['nord-ouest', -1602, 63, -5501, 'gasoline'],
  ['montagne', -894, 136, 1293, 'gasoline'],
  ['montagne', -892, 136, 1293, 'gasoline'],
  ['montagne', -890, 136, 1293, 'gasoline'],
  ['ouest', 282, 68, -1437, 'gasoline'],
  ['ouest', 284, 68, -1437, 'gasoline'],
  ['ouest', 286, 68, -1437, 'gasoline'],
  ['Handrema sud', 1299, 67, 2834, 'gasoline'],
  ['Handrema sud', 1299, 67, 2836, 'gasoline'],
  ['Handrema sud', 1299, 67, 2838, 'gasoline'],
  ['Handrema', 1570, 72, 2644, 'gasoline'],
  ['Handrema', 1573, 72, 2644, 'gasoline'],
  ['Handrema', 1578, 72, 2648, 'gasoline'],
  ['Handrema', 1581, 72, 2648, 'gasoline'],
  ['Handrema', 1570, 72, 2645, 'gasoline'],
  ['Handrema', 1573, 72, 2645, 'gasoline'],
  ['Handrema', 1578, 72, 2649, 'diesel'],
  ['Handrema', 1581, 72, 2649, 'diesel'],
  ['Majicavo', 2402, 67, -1846, 'gasoline'],
  ['Majicavo', 2405, 67, -1846, 'gasoline'],
  ['Majicavo', 2402, 67, -1845, 'gasoline'],
  ['Majicavo', 2405, 67, -1845, 'gasoline'],
  ['Longoni', 2591, 69, -2856, 'gasoline'],
  ['Longoni', 2591, 69, -2853, 'gasoline'],
  ['Longoni', 2587, 69, -2848, 'gasoline'],
  ['Longoni', 2587, 69, -2845, 'gasoline'],
  ['Longoni', 2590, 69, -2856, 'gasoline'],
  ['Longoni', 2590, 69, -2853, 'gasoline'],
  ['Longoni', 2586, 69, -2848, 'diesel'],
  ['Longoni', 2586, 69, -2845, 'diesel'],
  ['Mamoudzou sud', 2602, 68, -714, 'gasoline'],
  ['Mamoudzou sud', 2611, 68, -714, 'gasoline'],
  ['Mamoudzou sud', 2605, 68, -715, 'gasoline'],
  ['Mamoudzou sud', 2614, 68, -715, 'gasoline'],
  ['Mamoudzou sud 2', 2797, 67, -572, 'gasoline'],
  ['Mamoudzou sud 2', 2799, 67, -572, 'gasoline'],
  ['Mamoudzou sud 2', 2801, 67, -572, 'gasoline'],
  ['Mamoudzou nord', 2831, 66, -1679, 'gasoline'],
  ['Mamoudzou nord', 2831, 66, -1676, 'gasoline'],
  ['Mamoudzou nord', 2827, 66, -1671, 'gasoline'],
  ['Mamoudzou nord', 2827, 66, -1668, 'gasoline'],
  ['Mamoudzou nord', 2832, 66, -1679, 'gasoline'],
  ['Mamoudzou nord', 2832, 66, -1676, 'gasoline'],
  ['Mamoudzou nord', 2828, 66, -1671, 'diesel'],
  ['Mamoudzou nord', 2828, 66, -1668, 'diesel'],
  ['Mamoudzou centre', 3048, 65, -1428, 'gasoline'],
  ['Mamoudzou centre', 3048, 65, -1425, 'gasoline'],
  ['Mamoudzou centre', 3049, 65, -1428, 'gasoline'],
  ['Mamoudzou centre', 3049, 65, -1425, 'gasoline']
  ]
}

function atheriaPompeReservoir(level, p) {
  var WW = Java.loadClass('mcinterface1211.WrapperWorld'), P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D')
  var te = WW.getWrapperFor(level).getTileEntity(new P3(p[1], p[2], p[3]))
  if (!te || typeof te.getTank !== 'function') return null
  return te.getTank()
}

// remplit la pompe i ; force : jusqu'au plafond tout de suite. Renvoie le niveau, ou -1 si la pompe n'est pas chargée.
function atheriaPompeRemplir(server, i, force) {
  var p = POMPES.liste[i], level = server.overworld()
  if (!level.isLoaded(ATHERIA_BP.containing(p[1], p[2], p[3]))) return -1
  var tank = atheriaPompeReservoir(level, p)
  if (!tank) return -1
  var pd = server.persistentData, cle = 'atheria_pompe_' + i, jour = Math.floor(Date.now() / 86400000)
  var avant = pd.contains(cle) ? pd.getInt(cle) : -1
  var niveau = tank.getFluidLevel()
  var voulu = force || avant < 0 ? POMPES.plafond : Math.min(POMPES.plafond, niveau + (jour - avant) * POMPES.parJour)
  if (voulu > niveau + 1) {
    var present = '' + tank.getFluid()
    if (niveau > 1 && present != p[4]) return niveau
    tank.fill(p[4], Java.loadClass('minecrafttransportsimulator.entities.instances.EntityFluidTank').WILDCARD_FLUID_MOD, voulu - niveau, true)
  }
  pd.putInt(cle, jour)
  return tank.getFluidLevel()
}

// la pompe la plus proche d'un joueur (index, distance)
function atheriaPompeProche(joueur) {
  var best = -1, d = 1e9
  POMPES.liste.forEach((p, i) => {
    var dx = p[1] - joueur.x, dz = p[3] - joueur.z, dd = Math.sqrt(dx * dx + dz * dz)
    if (dd < d) { d = dd; best = i }
  })
  return [best, Math.round(d)]
}

var POMPES_TICK = { n: 0 }
ServerEvents.tick(event => {
  if (++POMPES_TICK.n % POMPES.periode != 1200) return
  var server = event.server
  if (server.players.size() == 0) return
  POMPES.liste.forEach((p, i) => {
    try { atheriaPompeRemplir(server, i, false) } catch (e) { if (!POMPES.erreur) { POMPES.erreur = 1; console.warn('[Atheria pompes] ' + p[0] + ' : ' + e) } }
  })
})
