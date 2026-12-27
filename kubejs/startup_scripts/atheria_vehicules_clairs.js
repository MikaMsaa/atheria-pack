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
//  - ce qui est infabricable (ingrédient d'un mod absent) ne s'affiche plus aux établis.
global.atheriaRoueVoiture = [0.5, 0.85]
global.atheriaNus = {   // modèle -> roue d'origine (les packs n'en donnent pas) ; siège : celui des voitures de la maison
  'mtsofficialpack:scout': 'wheelmedium', 'mtsofficialpack:fordmustang69': 'wheelmedium', 'mtsofficialpack:merc230': 'wheelmedium',
  'mtsofficialpack:firetruck': 'wheellarge', 'mtsofficialpack:gmcbrig': 'wheellarge', 'oamp:stationmerc': 'wheelmedium',
  'oamp:cagouille': 'wheelmedium', 'oamp:escargot': 'wheelmedium', 'oamp:luxorama': 'wheelmedium', 'oamp:camaro': 'wheelmedium',
  'oamp:highwayman': 'wheelmedium'
}
global.atheriaInfabricables = ['atheriavh:pedalier', 'truckpack:wpricep', 'truckpack:wpricep_cisterna', 'truckpack:wpricep_conter']

StartupEvents.postInit(event => {
  try {
    var Pack = Java.loadClass('minecrafttransportsimulator.packloading.PackParser'), vus = {}, Entier = Java.loadClass('java.lang.Integer'), Liste = Java.loadClass('java.util.ArrayList'), n = { boites: 0, roues: 0, moteurs: 0, nus: 0, caches: 0 }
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
    console.info('[Atheria véhicules clairs] ' + n.roues + ' places de roue et ' + n.moteurs + ' de moteur élargies, ' + n.nus + ' modèles complétés, ' + n.boites + ' boîtes automatiques, ' + n.caches + ' objets infabricables cachés')
    // warn et jamais error : KubeJS refuse de lancer le jeu dès qu'un script de démarrage écrit une erreur
    if (n.nus != Object.keys(global.atheriaNus).length || n.caches != global.atheriaInfabricables.length) console.warn('[Atheria véhicules clairs] il manque des modèles, à revoir après une mise à jour des packs')
  } catch (e) { console.warn('[Atheria véhicules clairs] ' + e) }
})
