// Atheria - pompes à essence des stations-service (Mika 29/11 : « les stations essence devraient avoir des pompes
// fonctionnelles » ; 30/11 : « elles sont toutes vides, faudrait qu'elles soient remplies aléatoirement et une fois par
// semaine il y a un remplissage lui aussi aléatoire »).
// Les pompes sont des blocs MTS (mts:fuelpump) posés par le fil carte. Le script ne dépend pas de leur position exacte :
// autour de chaque station (rayon 32 blocs), il cherche les pompes posées et s'en occupe.
//  - Première fois qu'une pompe est vue : un remplissage au hasard, de vide à 5 000 mB (une sur quatre reste vide).
//  - Chaque semaine (lundi, heure de La Réunion) : un réapprovisionnement lui aussi au hasard, de 0 à 4 000 mB
//    (une pompe sur trois n'est pas livrée), sans dépasser 6 000 mB. Une seule livraison même après des semaines d'absence.
//  - Essence partout ; gazole sur 2 pompes des grandes stations (Handrema, Longoni, Mamoudzou nord).
// « gasoline » et « diesel » sont les noms de carburant internes à MTS (moteurs amci4, quad, fordfe428 et detroitdiesel).
// La station n'est servie que chargée (un joueur pas loin), vérifiée toutes les 2 minutes.
// Pour les testeurs : /test pompe remplit la pompe la plus proche, /test pompe semaine force la livraison de la station.
var POMPES = {
  rayon: 32, periode: 2400, plafond: 6000,
  depart: { vide: 0.25, min: 500, max: 5000 },
  semaine: { rien: 1 / 3, min: 1000, max: 4000 },
  // [nom, x, z, grande station]
  stations: [
    ['nord-ouest', -1604, -5501, false],
    ['montagne', -892, 1293, false],
    ['ouest', 284, -1437, false],
    ['Handrema sud', 1299, 2836, false],
    ['Handrema', 1576, 2646, true],
    ['Majicavo', 2404, -1846, false],
    ['Longoni', 2588, -2850, true],
    ['Mamoudzou sud', 2608, -714, false],
    ['Mamoudzou sud 2', 2799, -572, false],
    ['Mamoudzou nord', 2830, -1674, true],
    ['Mamoudzou centre', 3048, -1426, false]
  ]
}

function atheriaPompesSemaine() {
  // semaines comptées depuis un lundi, en heure de La Réunion (UTC+4) ; le 1/1/1970 était un jeudi
  return Math.floor((Date.now() + 4 * 3600000 + 3 * 86400000) / (7 * 86400000))
}

function atheriaPompeHasard(min, max) {
  return Math.round((min + Math.random() * (max - min)) / 100) * 100
}

// pompes posées autour d'une station chargée : [{x, y, z, cle, fluide}] (null si la station n'est pas chargée)
function atheriaPompesStation(level, st) {
  if (!level.isLoaded(ATHERIA_BP.containing(st[1], 64, st[2]))) return null
  var R = POMPES.rayon, trouvees = []
  for (var cx = (st[1] - R) >> 4; cx <= (st[1] + R) >> 4; cx++) {
    for (var cz = (st[2] - R) >> 4; cz <= (st[2] + R) >> 4; cz++) {
      if (!level.hasChunk(cx, cz)) continue
      level.getChunk(cx, cz).getBlockEntities().keySet().forEach(pos => {
        if (Math.abs(pos.x - st[1]) > R || Math.abs(pos.z - st[2]) > R) return
        if ('' + level.getBlock(pos.x, pos.y, pos.z).id != 'mts:fuelpump') return
        trouvees.push({ x: pos.x, y: pos.y, z: pos.z, cle: pos.x + '_' + pos.y + '_' + pos.z, fluide: 'gasoline' })
      })
    }
  }
  trouvees.sort((a, b) => a.x - b.x || a.z - b.z || a.y - b.y)
  if (st[3] && trouvees.length >= 4) { trouvees[trouvees.length - 1].fluide = 'diesel'; trouvees[trouvees.length - 2].fluide = 'diesel' }
  return trouvees
}

function atheriaPompeReservoir(level, x, y, z) {
  var WW = Java.loadClass('mcinterface1211.WrapperWorld'), P3 = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D')
  var te = WW.getWrapperFor(level).getTileEntity(new P3(x, y, z))
  if (!te || typeof te.getTank !== 'function') return null
  return te.getTank()
}

// ajoute q mB (sans dépasser le plafond) ; renvoie le niveau
function atheriaPompeAjouter(tank, fluide, q) {
  var niveau = tank.getFluidLevel()
  if (niveau > 1 && '' + tank.getFluid() != fluide) return niveau
  var ajout = Math.min(q, POMPES.plafond - niveau)
  if (ajout > 0) tank.fill(fluide, Java.loadClass('minecrafttransportsimulator.entities.instances.EntityFluidTank').WILDCARD_FLUID_MOD, ajout, true)
  return tank.getFluidLevel()
}

// s'occupe d'une pompe : premier remplissage ou livraison de la semaine ; forcer : livraison tout de suite
function atheriaPompeServir(server, level, pompe, forcer) {
  var tank = atheriaPompeReservoir(level, pompe.x, pompe.y, pompe.z)
  if (!tank) return -1
  var pd = server.persistentData
  if (!pd.contains('atheria_pompes')) pd.put('atheria_pompes', new (Java.loadClass('net.minecraft.nbt.CompoundTag'))())
  var suivi = pd.getCompound('atheria_pompes'), semaine = atheriaPompesSemaine()
  if (!suivi.contains(pompe.cle)) {
    // première fois : au hasard, parfois vide
    if (Math.random() >= POMPES.depart.vide) atheriaPompeAjouter(tank, pompe.fluide, atheriaPompeHasard(POMPES.depart.min, POMPES.depart.max))
    suivi.putInt(pompe.cle, semaine)
  } else if (forcer || suivi.getInt(pompe.cle) < semaine) {
    if (forcer || Math.random() >= POMPES.semaine.rien) atheriaPompeAjouter(tank, pompe.fluide, atheriaPompeHasard(POMPES.semaine.min, POMPES.semaine.max))
    suivi.putInt(pompe.cle, semaine)
  }
  pd.put('atheria_pompes', suivi)
  return tank.getFluidLevel()
}

// la station la plus proche d'un joueur : [index, distance]
function atheriaPompesStationProche(joueur) {
  var best = -1, d = 1e9
  POMPES.stations.forEach((st, i) => {
    var dx = st[1] - joueur.x, dz = st[2] - joueur.z, dd = Math.sqrt(dx * dx + dz * dz)
    if (dd < d) { d = dd; best = i }
  })
  return [best, Math.round(d)]
}

var POMPES_TICK = { n: 0 }
ServerEvents.tick(event => {
  if (++POMPES_TICK.n % POMPES.periode != 1200) return
  var server = event.server
  if (server.players.size() == 0) return
  var level = server.overworld()
  POMPES.stations.forEach(st => {
    try {
      var l = atheriaPompesStation(level, st)
      if (l) l.forEach(pompe => atheriaPompeServir(server, level, pompe, false))
    } catch (e) {
      if (!POMPES.erreur) { POMPES.erreur = 1; console.warn('[Atheria pompes] ' + st[0] + ' : ' + e) }
    }
  })
})
