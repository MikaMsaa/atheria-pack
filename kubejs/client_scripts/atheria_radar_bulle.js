// Atheria - ce que fait le détecteur de survivants, au survol
ItemEvents.modifyTooltips(event => {
  event.add('atheria:detecteur_survivants', [Text.gray('Clic droit : choisis un joueur, il est repéré pendant 10 min.'), Text.gray('Il est prévenu et voit ta zone, pas ton nom. Use 1 pile de lampe.')])
})
