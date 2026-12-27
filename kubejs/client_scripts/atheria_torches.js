// Atheria : comment rallumer une torche (atheria_torches.js, côté serveur)
ItemEvents.modifyTooltips(event => {
  event.add('atheria:flambeau_eteint', [Text.gray('Clic droit avec un briquet sur toi pour la rallumer.')])
  event.add('minecraft:torch', [Text.gray('Dure 10 min en main, environ 20 min posée.'), Text.gray('Éteinte, elle se rallume au briquet.')])
})
