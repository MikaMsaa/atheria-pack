// Atheria - dinosaures de Zamani (Mika 1/12) : le sang, le sérum et le trophée (voir server_scripts/atheria_zamani.js).
StartupEvents.registry('item', event => {
  // seringue vide de Jurassic Reborn sur un Zamani endormi ; les Goblini le paient, le sérum en demande deux
  event.create('atheria:sang_zamani').displayName('Sang de Zamani').texture('atheria:item/sang_zamani').maxStackSize(16).rarity('uncommon')
  // 10 minutes : les spores ne prennent pas, le gaz des mines et l'air toxique ne font rien (l'effet est donné par le serveur)
  event.create('atheria:serum_zamani').displayName('Sérum Zamani').texture('atheria:item/serum_zamani').maxStackSize(8).rarity('rare')
    .food(food => { food.nutrition(0).saturation(0.0).eatSeconds(1.6).alwaysEdible() })
  // dent des grands Zamani abattus : Eniy la rachète cher (le braconnage, lui, coûte une prime sur ta tête)
  event.create('atheria:trophee_zamani').displayName('Trophée de Zamani').texture('atheria:item/trophee_zamani').maxStackSize(16).rarity('uncommon')
})

StartupEvents.registry('mob_effect', event => {
  event.create('atheria:immunite_zamani').color(0x7FE08F).beneficial()
})
