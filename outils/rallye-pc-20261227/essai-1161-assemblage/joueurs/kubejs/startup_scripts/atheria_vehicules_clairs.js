// Atheria - véhicules clairs pour tout le monde (Mika 27/12 : « il faut que ça soit très intuitif ce qu'on peut et ce qu'on ne peut
// pas faire, les vélos demandent un moteur ce qui n'est pas logique »).
// Chargé par le jeu ET le serveur : les deux doivent accepter les mêmes pièces. Aucun fichier des packs n'est modifié.
//  - une roue de voiture va sur toutes les voitures : chaque modèle avait sa propre fourchette de tailles, et la « Roue moyenne » était
//    refusée sans un mot par presque toutes ;
//  - un moteur de voiture va dans toutes les voitures ordinaires. Camions, quad, deux-roues, sportives et supercars gardent leur règle
//    (atheria_vehicules_rares.js) ;
//  - tout véhicule fabriqué arrive complet : 11 modèles arrivaient sans roues ni sièges, 1 sans moteur ;
//  - il arrive fermé : 16 modèles se posaient capot et portières ouverts, le capot bouchait la vue du conducteur ;
//  - le vélo : son pédalier ne s'enlève plus et ne se fabrique plus à l'établi de moteurs ;
//  - toutes les boîtes passent leurs vitesses seules : 36 moteurs sur 53 (quad, V8 des voitures de la maison...) étaient en boîte manuelle,
//    rien ne le disait, et les joueurs restaient en première ;
//  - le tableau de bord arrive avec ses cadrans : les packs prévoient les places et les laissent vides (Mika 27/12, intérieurs) ;
//  - ce qui est infabricable (ingrédient d'un mod absent) ne s'affiche plus aux établis.
global.atheriaRoueVoiture = [0.5, 0.85]
global.atheriaNus = {   // modèle -> roue d'origine (les packs n'en donnent pas) ; siège : celui des voitures de la maison
  'mtsofficialpack:scout': 'wheelmedium', 'mtsofficialpack:fordmustang69': 'wheelmedium', 'mtsofficialpack:merc230': 'wheelmedium',
  'mtsofficialpack:firetruck': 'wheellarge', 'mtsofficialpack:gmcbrig': 'wheellarge', 'oamp:stationmerc': 'wheelmedium',
  'oamp:cagouille': 'wheelmedium', 'oamp:escargot': 'wheelmedium', 'oamp:luxorama': 'wheelmedium', 'oamp:camaro': 'wheelmedium',
  'oamp:highwayman': 'wheelmedium'
}
global.atheriaInfabricables = ['atheriavh:pedalier', 'truckpack:wpricep', 'truckpack:wpricep_cisterna', 'truckpack:wpricep_conter']

// Le plus grand cadran est le compteur de vitesse ; s'il y en a deux grands, compte-tours à gauche et vitesse à droite. Puis l'utile d'abord.
// En km/h partout, comme l'écran du jeu. La place 395,25 des packs n'est que pour l'affichage plat de MTS : au milieu du plancher, on l'ignore.
global.atheriaCadrans = liste => {
  var l = []
  for (var i = 0; i < liste.size(); i++) {
    var c = liste.get(i), deja = c.defaultInstrument ? '' + c.defaultInstrument : ''
    if (/spedometer/.test(deja)) c.defaultInstrument = 'mtsofficialpack:instrument_car_spedometer_kph'
    else if (!deja && !(c.hudX == 395 && c.hudY == 25)) l.push(c)
  }
  l.sort((a, b) => Math.abs(b.scale - a.scale) > 0.0001 ? b.scale - a.scale : b.pos.x - a.pos.x)
  var noms = ['spedometer_kph', 'tachometer', 'fuelqty', 'enginetemp_c', 'oilpressure_b', 'electric', 'clock', 'gear', 'oilpressure_p']
  if (l.length > 1 && Math.abs(l[0].scale - l[1].scale) < 0.0001) { noms[0] = 'tachometer'; noms[1] = 'spedometer_kph' }
  l.forEach((c, k) => { if (noms[k]) c.defaultInstrument = 'mtsofficialpack:instrument_car_' + noms[k] })
  return l.length
}

// Modèles dont les packs n'ont prévu aucune place, ou une place dans le vide : [cadran, x, y, z, inclinaison, diamètre], relevés sur le modèle.
global.atheriaCadransAjoutes = {
  'panzerkrieg:kubel': [['spedometer_kph', 0.048, 0.638, 1.763, 15, 0.115], ['fuelqty', -0.045, 0.66, 1.768, 15, 0.075], ['enginetemp_c', -0.045, 0.578, 1.747, 15, 0.075]],
  'svmp:valkyrie': [['tachometer', -0.038, 0.372, 2.08, 0, 0.066], ['spedometer_kph', -0.112, 0.372, 2.08, 0, 0.066], ['fuelqty', -0.014, 0.312, 2.08, 0, 0.05], ['enginetemp_c', -0.075, 0.312, 2.08, 0, 0.05], ['clock', -0.136, 0.312, 2.08, 0, 0.05]],
  'truckpack:volvo': [['fuelqty', 0.86, 1.765, 5.352, 4, 0.075], ['tachometer', 0.768, 1.765, 5.325, 4, 0.105], ['spedometer_kph', 0.662, 1.765, 5.306, 6, 0.105], ['enginetemp_c', 0.574, 1.77, 5.286, 6, 0.075]],
  'truckpack:scania': [['tachometer', 0.984, 1.742, 5.796, 18, 0.1], ['spedometer_kph', 0.872, 1.742, 5.796, 18, 0.1], ['fuelqty', 1.0, 1.66, 5.77, 18, 0.065], ['enginetemp_c', 0.75, 1.68, 5.776, 18, 0.075]],
  'truckpack:daf105xfobj': [['tachometer', 1.052, 1.806, 5.563, 34, 0.13], ['fuelqty', 0.936, 1.806, 5.563, 34, 0.085], ['enginetemp_c', 0.838, 1.806, 5.563, 34, 0.085], ['spedometer_kph', 0.722, 1.806, 5.563, 34, 0.13]]
}
global.atheriaCadransAjoutes['svmp:valkyriespider'] = global.atheriaCadransAjoutes['svmp:valkyrie']
global.atheriaAjouterCadrans = (liste, plus) => {
  var Place = Java.loadClass('minecrafttransportsimulator.jsondefs.JSONInstrumentDefinition'), P = Java.loadClass('minecrafttransportsimulator.baseclasses.Point3D'), R = Java.loadClass('minecrafttransportsimulator.baseclasses.RotationMatrix')
  plus.forEach((q, k) => {
    var c = new Place()
    c.pos = new P(q[1], q[2], q[3]); c.rot = new R().setToAngles(new P(q[4], 0, 0)); c.scale = q[5] / 8
    c.hudX = 40 + 80 * k; c.hudY = 40; c.hudScale = 0.5; c.placeOnPanel = true
    c.defaultInstrument = 'mtsofficialpack:instrument_car_' + q[0]
    liste.add(c)
  })
  return plus.length
}

StartupEvents.postInit(event => {
  try {
    var Pack = Java.loadClass('minecrafttransportsimulator.packloading.PackParser'), vus = {}, Entier = Java.loadClass('java.lang.Integer'), Liste = Java.loadClass('java.util.ArrayList'), n = { boites: 0, roues: 0, moteurs: 0, nus: 0, caches: 0, cadrans: 0 }
    Pack.getAllPackItems().forEach(it => {
      var d = it.definition, r = '' + it.getRegistrationName(), sub = it.subDefinition ? '' + it.subDefinition.subName : ''
      var cle = (sub && r.endsWith(sub) ? r.slice(0, r.length - sub.length) : r).replace('.', ':')
      if (vus[cle]) return
      vus[cle] = true
      if (global.atheriaInfabricables.indexOf(cle) >= 0) { d.general.materialLists.forEach(l => l.clear()); n.caches++ }
      if (d.engine && d.generic && /^engine_car/.test('' + d.generic.type)) {
        var e = d.engine
        if (cle == 'ccynho:x8engine') { e.maxSafeRPM = 7000; e.revlimitRPM = 6650 }   // 700 dans le pack, un zéro oublié : le moteur s'étouffait
        // monte à 90 % du régime sûr ; redescend sous 80 % du régime où le rapport vient de tomber, donc jamais d'aller-retour
        if (e.gearRatios.size() > 3 && !e.upShiftRPM) {
          var haut = new Liste(), bas = new Liste(), h = e.maxSafeRPM * 0.9
          for (var g = 0; g < e.gearRatios.size(); g++) {
            var a = g > 2 ? e.gearRatios.get(g - 1) : 0
            haut.add(Entier.valueOf(Math.round(h))); bas.add(Entier.valueOf(a > 0 ? Math.round(h * 0.8 * e.gearRatios.get(g) / a) : 0))
          }
          e.upShiftRPM = haut; e.downShiftRPM = bas
        }
        if (!e.isAutomatic) { e.isAutomatic = true; n.boites++ }
        if (e.shiftSpeed < 10) e.shiftSpeed = 10
      }
      // démarre en 5 s au plus : les turbines et le bus demandaient 7 à 10 s, soit toute la batterie au premier essai
      if (d.engine && d.engine.starterPower > 0 && d.engine.startRPM / d.engine.starterPower > 100) d.engine.starterPower = Math.ceil(d.engine.startRPM / 100)
      if (!d.parts || !d.motorized || d.motorized.isAircraft) return
      var plus = global.atheriaCadransAjoutes[cle]
      if (cle == 'vehiclesofsurvival:voscarrion') [[0.443, 0.785], [0.37, 0.8], [0.277, 0.8], [0.204, 0.785]].forEach((q, k) => { var c = d.instruments.get(k); c.pos.x = q[0]; c.pos.y = q[1]; c.pos.z = 1.803; c.scale = k % 3 ? 0.011 : 0.0068 })   // le pack les a mis sous la planche
      if (plus) { if (!d.instruments) d.instruments = new Liste(); n.cadrans += global.atheriaAjouterCadrans(d.instruments, plus) }
      else if (d.instruments) n.cadrans += global.atheriaCadrans(d.instruments)
      if (d.initialVariables) d.initialVariables.removeIf(x => /door|hood|trunk/i.test('' + x))
      var roue = global.atheriaNus[cle], velo = cle == 'atheriavh:velo'
      if (roue) n.nus++
      d.parts.forEach(q => {
        var t = '' + q.types, perso = q.customTypes && !q.customTypes.contains('') && !q.customTypes.contains('atheria_course')
        if (/ground_wheel(,|\])/.test(t)) {
          if (roue && !q.defaultPart && !q.isSpare) q.defaultPart = 'mtsofficialpack:' + roue
          if (!perso && q.maxValue > 0 && q.maxValue < 0.9) {
            q.minValue = Math.min(q.minValue, global.atheriaRoueVoiture[0]); q.maxValue = Math.max(q.maxValue, global.atheriaRoueVoiture[1]); n.roues++
          }
        } else if (/engine_car(,|\])/.test(t)) {
          if (cle == 'svmp:t180') q.defaultPart = 'svmp:swiftgtiengine'
          if (velo) q.isPermanent = true
          if (!perso && q.maxValue > 0.3) { if (q.minValue < 0.25 || cle == 'vehiclesofsurvival:vosexplorer') q.minValue = 0; q.maxValue = 10; n.moteurs++ }
        } else if (roue && /seat/.test(t) && !q.defaultPart) {
          if (q.pos.z >= 0) q.defaultPart = 'mtsofficialpack:carseat_grey'
          else q.isController = false   // coffre du break : place laissée aux caisses, et le pack y avait mis un 2e volant
        }
      })
    })
    console.info('[Atheria véhicules clairs] ' + n.roues + ' places de roue et ' + n.moteurs + ' de moteur élargies, ' + n.nus + ' modèles complétés, ' + n.boites + ' boîtes automatiques, ' + n.cadrans + ' cadrans posés, ' + n.caches + ' objets infabricables cachés')
    // warn et jamais error : KubeJS refuse de lancer le jeu dès qu'un script de démarrage écrit une erreur
    if (n.nus != Object.keys(global.atheriaNus).length || n.caches != global.atheriaInfabricables.length) console.warn('[Atheria véhicules clairs] il manque des modèles, à revoir après une mise à jour des packs')
  } catch (e) { console.warn('[Atheria véhicules clairs] ' + e) }
})
