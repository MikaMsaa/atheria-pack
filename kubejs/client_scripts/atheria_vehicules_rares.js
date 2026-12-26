// Atheria : à quoi servent les pièces rares, et quelles pièces montent sur une supercar
ItemEvents.modifyTooltips(event => {
  event.add('atheria:piece_sport', [Text.gray('Voitures et motos sportives, leur moteur, et roues de course.'), Text.gray('Coffres des lieux dangereux, largages, avant-postes.')])
  event.add('atheria:piece_course', [Text.gray('Supercars et leur moteur.'), Text.gray('Lieux les plus dangereux, largages, avant-postes.')])
  var ids = Ingredient.of('@mts').itemIds
  global.atheriaPiecesCourse.forEach(c => ids.forEach(i => {
    if (('' + i).indexOf('mts:' + c.replace(':', '.')) == 0) event.add('' + i, [Text.gold('Pièce de supercar')])
  }))
  global.atheriaMoteursSport.forEach(c => ids.forEach(i => {
    if (('' + i).indexOf('mts:' + c.replace(':', '.')) == 0) event.add('' + i, [Text.yellow('Moteur de sportive')])
  }))
})
