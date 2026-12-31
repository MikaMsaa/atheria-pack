// Atheria - truelle de chantier (Mika 30/12, mise à jour des bases) ; ses règles : server_scripts/atheria_base_truelle.js
StartupEvents.registry('item', event => { event.create('atheria:truelle').displayName('Truelle de chantier').texture('atheria:item/truelle').parentModel('minecraft:item/handheld').maxStackSize(1) })
