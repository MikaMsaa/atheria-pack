// Atheria - détecteur de survivants (Mika 29/12, mise à jour PvP) ; ses règles : server_scripts/atheria_radar_joueurs.js
StartupEvents.registry('item', event => {
  event.create('atheria:detecteur_survivants').displayName('Détecteur de survivants').texture('atheria:item/detecteur_survivants').maxStackSize(1)
})
