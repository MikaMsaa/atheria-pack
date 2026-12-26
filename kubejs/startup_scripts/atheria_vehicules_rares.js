// Atheria - rareté des véhicules (Mika 26/12 : « si on a le même craft pour tout ça gâche la rareté d'avoir certaines voitures ou motos »).
// Chargé par le jeu ET le serveur. Les prix sont dans config/mtscraftingoverrides.json (sources/recettes-vehicules/recettes_rarete.py),
// le butin et les échanges dans server_scripts/atheria_vehicules_rares.js.
StartupEvents.registry('item', event => {
  event.create('atheria:piece_sport').displayName('Pièce sport').texture('atheria:item/piece_sport').maxStackSize(16).rarity('uncommon')
  event.create('atheria:piece_course').displayName('Pièce de course').texture('atheria:item/piece_course').maxStackSize(16).rarity('epic')
})

// Une supercar se trouve aussi en épave dans la rue : elle ne prend qu'un moteur et des roues de course, sinon le moteur le moins
// cher suffisait à la faire rouler. Les autres véhicules acceptent toujours tout ce qu'ils acceptaient, pièces de course comprises.
global.atheriaSupercars = ['svmp:evija', 'svmp:valkyrie', 'svmp:valkyriespider', 'svmp:wiesmann', 'svmp:sagaris', 'svmp:pantera', 'svmp:037stradale',
  'svmp:037', 'svmp:betamontecarlogr5', 'svmp:meganemaxi', 'ccynho:gtb']
global.atheriaPiecesCourse = ['svmp:evijaengine', 'svmp:valkyrieengine', 'svmp:wiesmannengine', 'svmp:sagarisengine',
  'svmp:panteraengine', 'svmp:037engine', 'svmp:meganeenginemaxi', 'ccynho:gtbengine', 'svmp:evijawheel', 'svmp:valkyriewheelaero', 'svmp:wiesmannwheel',
  'svmp:sagariswheel', 'svmp:panterawheel', 'svmp:037wheel', 'svmp:betamontecarlogr5wheeld10', 'svmp:betamontecarlogr5wheeld11', 'svmp:meganewheelmaxi',
  'ccynho:gtbwheel']
// Les sportives qui se trouvent en épave ne prennent qu'un moteur de sportive (ou de supercar) : sinon le petit moteur du quad
// les faisait rouler pour le prix d'une citadine (revue du 26/12). Leurs roues restent libres.
global.atheriaSportives = ['svmp:w201', 'svmp:betamontecarlo', 'svmp:f30', 'svmp:ghia', 'svmp:citadel', 'svmp:citadelp', 'oamp:camaro', 'oamp:highwayman']
global.atheriaMoteursSport = ['svmp:w201engine', 'svmp:betamontecarloengine', 'svmp:f30engine', 'svmp:ghiaengine', 'svmp:citadelengine',
  'svmp:swiftgtienginecustom', 'oamp:enginecamarov8']

StartupEvents.postInit(event => {
  try {
    var Pack = Java.loadClass('minecrafttransportsimulator.packloading.PackParser'), Liste = Java.loadClass('java.util.ArrayList')
    var MARQUE = 'atheria_course', SPORT = 'atheria_sport', vus = {}, n = { course: 0, supercars: 0, sport: 0, sportives: 0 }
    Pack.getAllPackItems().forEach(it => {
      // packID et systemName sont invisibles depuis KubeJS : on les relit dans « pack.modeleteinte »
      var d = it.definition, r = '' + it.getRegistrationName(), sub = it.subDefinition ? '' + it.subDefinition.subName : ''
      var cle = (sub && r.endsWith(sub) ? r.slice(0, r.length - sub.length) : r).replace('.', ':')
      if (vus[cle]) return
      vus[cle] = true
      if (global.atheriaPiecesCourse.indexOf(cle) >= 0) { d.generic.customType = MARQUE; n.course++; return }
      if (global.atheriaMoteursSport.indexOf(cle) >= 0) { d.generic.customType = SPORT; n.sport++; return }
      if (!d.parts) return
      var sup = global.atheriaSupercars.indexOf(cle) >= 0, spo = global.atheriaSportives.indexOf(cle) >= 0
      if (sup) n.supercars++
      if (spo) n.sportives++
      d.parts.forEach(q => {
        var mot = /engine_car/.test('' + q.types)
        if (!(mot || /ground_wheel/.test('' + q.types)) || q.customTypes) return
        var l = new Liste()
        if (!sup && !(spo && mot)) l.add('')
        if (!sup && mot) l.add(SPORT)
        l.add(MARQUE)
        q.customTypes = l
      })
    })
    console.info('[Atheria rareté] ' + n.course + ' pièces de course, ' + n.supercars + ' supercars, ' + n.sport + ' moteurs de sportive, ' + n.sportives + ' sportives')
    // warn et jamais error : KubeJS refuse de lancer le jeu dès qu'un script de démarrage écrit une erreur
    if (n.course != global.atheriaPiecesCourse.length || n.supercars != global.atheriaSupercars.length || n.sport != global.atheriaMoteursSport.length || n.sportives != global.atheriaSportives.length) console.warn('[Atheria rareté] il manque des modèles, à revoir après une mise à jour des packs')
  } catch (e) { console.warn('[Atheria rareté] ' + e) }
})
