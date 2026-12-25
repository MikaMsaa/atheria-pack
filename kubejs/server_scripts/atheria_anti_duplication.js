// Atheria - duplication connue de Create 6.0.10 (tickets Create #8082, #8046, #8155, encore ouverts au 25/12/2026) :
// un colis incomplet passé dans un Re-Packager avec une commande de fabrication ressort avec la recette entière
// (banc 25/12 : 1 planche entrée, 1 colis de 4 planches sorti). Le mod public « Create: Re-Packager Fix » 1.1.0 corrige
// ce cas mais bloque le serveur sur le même colis (boucle sans fin dans PackageRepackageHelper.repack, banc 25/12).
// Le Re-Packager ne sert qu'à l'automatisation des commandes de fabrication : il n'est plus fabricable ni posable.
ServerEvents.recipes(event => {
  event.remove({ output: 'create:repackager' })
})

BlockEvents.placed('create:repackager', event => {
  var p = event.player
  if (p && p.isCreative()) return
  if (p) p.setStatusMessage(Text.of('Le Re-Packager est désactivé sur Atheria (duplication connue de Create).'))
  event.cancel()
})
