// Atheria - eau sur le feu de camp (retour de Mika du 19/12) : faire bouillir de l'eau donnait un nucléotide d'ADN.
// Jurassic Reborn a une recette « n'importe quelle potion -> nucléotide » au feu de camp et au four, qui passait devant
// celles de la soif. On la retire aux deux endroits (elle reste au haut fourneau, où la soif n'a pas de recette), et une
// seule cuisson au feu de camp donne de l'eau purifiée, quelle que soit la pureté de départ (avant : un cran par cuisson).
ServerEvents.recipes(event => {
  event.remove({ id: 'jurassicreborn:dna_base_material_from_campfire' })
  event.remove({ id: 'jurassicreborn:dna_base_material' })
  var EAU = { potion_contents: { potion: 'minecraft:water' } }
  var recipients = [['minecraft:potion', EAU], ['minecraft:water_bucket', {}], ['thirst:terracotta_water_bowl', {}]]
  recipients.forEach(r => {
    event.remove({ type: 'minecraft:campfire_cooking', output: r[0] })
    // -1 = récipient sans pureté notée (bouteille remplie avant la soif, butin) : composants exacts.
    ;[-1, 0, 1, 2].forEach(p => {
      var comp = Object.assign({}, r[1]), res = Object.assign({ 'thirst:purity': 3 }, r[1])
      if (p >= 0) comp['thirst:purity'] = p
      event.custom({
        type: 'minecraft:campfire_cooking',
        ingredient: { type: 'neoforge:components', items: r[0], components: comp, strict: p < 0 },
        result: { id: r[0], count: 1, components: res },
        experience: 0.35,
        cookingtime: 300
      }).id('atheria:eau_feu/' + r[0].split(':')[1] + '_' + (p < 0 ? 'sans' : p))
    })
  })
})
