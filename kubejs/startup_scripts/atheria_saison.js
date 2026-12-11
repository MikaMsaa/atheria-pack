// priority: 100
// Atheria - date d'ouverture de la saison : LA SEULE date à changer si l'ouverture bouge encore.
// Mika 8/12 : ouverture repoussée au samedi 26/12/2026 à 21 h (heure de Paris), et toutes les autres dates d'une semaine.
// Avant ce fichier, chaque calendrier portait ses propres dates, et trois étaient restés sur le 19/12 : les actes et les deux
// grands événements, les vagues d'armes lourdes, le plafond du butin. Maintenant tout se compte en jours depuis l'ouverture :
//   - server_scripts/atheria_actes_calendrier.js : fin de la bêta, actes II à V, sirène, lune de sang ;
//   - startup_scripts/atheria_calendrier_armes.js : vagues d'armes lourdes ;
//   - server_scripts/atheria_butin_distance.js : plafond du butin selon la semaine.
// Chargé avant les autres scripts de démarrage (priorité 100). Un changement ici demande un redémarrage du serveur et du jeu.
global.ATHERIA_SAISON = {
  ouverture: Date.UTC(2026, 11, 26, 20, 0)   // samedi 26/12/2026, 21 h à Paris (20 h UTC ; mois comptés à partir de 0)
}

// instant (en millisecondes) situé « jours » jours et « heures » heures après l'ouverture ; valeurs négatives : avant
global.atheriaSaisonDate = function (jours, heures) {
  return global.ATHERIA_SAISON.ouverture + ((jours || 0) * 24 + (heures || 0)) * 3600000
}
