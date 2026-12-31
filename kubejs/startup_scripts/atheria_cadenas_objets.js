// Atheria - cadenas et crochets (Mika 30/12, mise à jour des bases) ; leurs règles : server_scripts/atheria_pillage_cadenas.js
StartupEvents.registry('item', event => {
  event.create('atheria:cadenas_1').displayName('Cadenas simple').texture('atheria:item/cadenas_1').maxStackSize(16)
  event.create('atheria:cadenas_2').displayName('Cadenas renforcé').texture('atheria:item/cadenas_2').maxStackSize(16)
  event.create('atheria:cadenas_3').displayName('Cadenas blindé').texture('atheria:item/cadenas_3').maxStackSize(16)
  event.create('atheria:crochet').displayName('Crochet').texture('atheria:item/crochet').maxStackSize(16)
})
