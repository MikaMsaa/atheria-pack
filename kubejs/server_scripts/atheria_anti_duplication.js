// Atheria - duplication connue de Create 6.0.10 (tickets Create #8082, #8046, #8155, encore ouverts au 25/12/2026) :
// un colis incomplet passé dans un Re-Packager avec une commande de fabrication ressort avec la recette entière
// (banc 25/12 : 1 planche entrée, 1 colis de 4 planches sorti). Le mod public « Create: Re-Packager Fix » 1.1.0 corrige
// ce cas mais bloque le serveur sur le même colis (boucle sans fin dans PackageRepackageHelper.repack, banc 25/12).
// Le Re-Packager ne sert qu'à l'automatisation des commandes de fabrication : il n'est plus fabricable ni posable.
// Écrans de tâches de FTB Quests (8 pierres + 1 livre) : un entonnoir en ressort l'avancée d'une quête en objets, et chaque
// alliance créée recopie cette avancée (banc 25/12 : 49 bons CAF donnés une fois, 147 ressortis en 3 alliances). Ils ne
// servent qu'à automatiser les remises : ni fabricables ni posables non plus.
var DUPLI_BLOCS = ['create:repackager', 'ftbquests:screen_1', 'ftbquests:screen_3', 'ftbquests:screen_5', 'ftbquests:screen_7']

ServerEvents.recipes(event => {
  DUPLI_BLOCS.concat('ftbquests:task_screen_configurator').forEach(id => event.remove({ output: id }))
})

BlockEvents.placed(DUPLI_BLOCS, event => {
  var p = event.player
  if (p && p.isCreative()) return
  if (p) p.setStatusMessage(Text.of('Ce bloc est désactivé sur Atheria : il permet de dupliquer des objets.'))
  event.cancel()
})
