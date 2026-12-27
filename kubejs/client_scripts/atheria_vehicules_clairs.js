// Atheria : sur quel véhicule va cette pièce (Mika 27/12, règles de startup_scripts/atheria_vehicules_clairs.js et atheria_vehicules_rares.js).
// L'utile d'abord ; la fiche technique du mod (régimes, rapports, adhérence...) reste sous Maj.
ItemEvents.modifyTooltips(event => {
  try {
    var PROPRE = { pedalier: 'le vélo', roue_velo: 'le vélo', moteur_scooter: 'le scooter', roue_scooter: 'le scooter', moteur_mono: 'la moto tout-terrain',
      roue_trail: 'la moto tout-terrain', moteur_bicylindre: 'la moto de route', roue_route: 'la moto de route' }
    var CARBURANT = { gasoline: 'essence', diesel: 'gazole ou essence', electricity: 'électricité, à une borne de recharge' }
    var Pack = Java.loadClass('minecrafttransportsimulator.packloading.PackParser')
    Pack.getAllPackItems().forEach(it => {
      var d = it.definition, g = d.generic, reg = '' + it.getRegistrationName(), sub = it.subDefinition ? '' + it.subDefinition.subName : ''
      // la famille se lit dans les listes de atheria_vehicules_rares.js : les bulles sont écrites avant qu'il ne marque les pièces
      var cle = (sub && reg.endsWith(sub) ? reg.slice(0, reg.length - sub.length) : reg).replace('.', ':'), id = 'mts:' + reg
      if (d.motorized) {
        if (!d.motorized.isTrailer && !d.motorized.isAircraft) event.modify(id, t => t.insert(1, [Text.green(cle == 'atheriavh:velo' ? 'Clic droit au sol pour le poser. Ni moteur, ni essence.' : 'Clic droit au sol pour le poser. Il arrive complet : fais le plein.')]))
        return
      }
      if (!g || !g.type) return
      var type = '' + g.type, c = g.customType ? '' + g.customType : '', t
      var moteur = type == 'engine_car', roue = type == 'ground_wheel'
      if (!moteur && !roue) return
      var course = global.atheriaPiecesCourse.indexOf(cle) >= 0, sport = global.atheriaMoteursSport.indexOf(cle) >= 0
      if (PROPRE[c]) t = PROPRE[c]
      else if (c && !course && !sport) return
      else if (moteur) {
        var k = d.engine.fuelConsumption
        t = (course ? 'supercars, sportives et ' : sport ? 'sportives et ' : '') + 'toutes les voitures ordinaires' + (k <= 0.25 ? ', quad' : k >= 0.4 ? ', camions et bus' : '')
      } else {
        var h = d.ground.height
        if (h > 1.1) return
        t = course ? 'supercars, et toutes les voitures' : h >= 0.9 ? 'camion, bus, ambulance, quad' : 'toutes les voitures, pickups et fourgons, sauf les supercars'
      }
      var lignes = [Text.green('Va sur : ' + t + '.'), Text.gray('En main, clic droit sur le véhicule pour ' + (moteur ? 'le' : 'la') + ' poser.')]
      if (moteur && c != 'pedalier') lignes.push(Text.gray('Carburant : ' + (CARBURANT['' + d.engine.fuelType] || 'essence') + '.'))
      event.modify(id, { shift: true }, x => x.insert(1, lignes))
      event.modify(id, { shift: false }, x => { for (var i = 0; i < 30; i++) x.removeLine(1); x.add(lignes.concat([Text.darkGray('Maj : fiche technique')])) })
    })
  } catch (e) { console.error('[Atheria véhicules clairs] ' + e) }
})

// Avec un shader, les cadrans et voyants éclairés ne se voient que dessinés avec les vitres (réglage « lightsTransp » de MTS) ; sans shader, l'inverse.
ClientEvents.tick(event => {
  if (Client.level == null || Client.level.gameTime % 20) return
  try {
    var r = Java.loadClass('minecrafttransportsimulator.systems.ConfigSystem').client.renderingSettings.lightsTransp
    var actif = Java.loadClass('net.irisshaders.iris.Iris').isPackInUseQuick()
    if (r.value != actif) r.value = actif
  } catch (e) { }
})
