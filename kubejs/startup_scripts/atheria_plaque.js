// Atheria - plaque d'un joueur battu (refonte du PvP, étape 1) ; ses règles : server_scripts/atheria_suites_combat.js
StartupEvents.registry('item', event => {
  event.create('atheria:plaque').displayName('Plaque').texture('atheria:item/plaque').maxStackSize(1)
})
