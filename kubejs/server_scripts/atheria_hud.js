// Atheria - envoi des affichages à l'écran (mod client atheria_hud, voir kubejs/client_scripts/atheria_hud.js).
// Remplace les simples messages du chat des mécaniques (Mika 24/11) : poche de gaz, explosion, tempête de cendres.
function atheriaHud(joueur, donnees) {
  try {
    joueur.sendData('atheria_hud', donnees)
  } catch (e) {
    console.warn('[Atheria HUD] envoi impossible à ' + joueur.username + ' : ' + e)
  }
}

// Message radio à l'écran (mod atheria_hud) : src = contrebandiers, primes, eniy, contrats, avantpostes, balise, semaine, honneur.
// accent : début du message mis en valeur (nom, lieu...), facultatif.
function atheriaHudRadio(joueur, src, texte, accent) {
  atheriaHud(joueur, { t: 'radio', src: src, texte: texte, accent: accent || '' })
}

// Annonce à tout le serveur : marquée « tous », pour que le HUD d'un joueur qui débute l'espace ou la garde pour plus
// tard (découverte progressive, atheria_progressif.js)
function atheriaHudRadioTous(server, src, texte, accent) {
  server.players.forEach(p => atheriaHud(p, { t: 'radio', src: src, texte: texte, accent: accent || '', tous: true }))
  // copie illustrée sur le Discord (atheria_discord.js) : le mod choisit les sources à recopier
  if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.radio(src, accent || '', texte))
}

// Tous les joueurs de la dimension à moins de « rayon » blocs du point
function atheriaHudAutour(niveau, x, y, z, rayon, donnees) {
  niveau.getPlayers().forEach(p => {
    if (p.distanceToSqr(x, y, z) <= rayon * rayon) atheriaHud(p, donnees)
  })
}

// Bannière en haut de l'écran (mod atheria_hud, étape 5) : genre = quete, evenement, danger, fin, signal, info.
// sur : petit surtitre espacé ; titre : grand titre (facultatif) ; texte : une ou deux phrases.
function atheriaHudBanniere(joueur, genre, sur, titre, texte, objets) {
  var d = { t: 'banniere', genre: genre, sur: sur || '', titre: titre || '', texte: texte || '' }
  if (objets) d.objets = objets   // objets reçus d'une quête, dessinés en grand (HUD 1.1.15)
  atheriaHud(joueur, d)
}

function atheriaHudBanniereTous(server, genre, sur, titre, texte) {
  server.players.forEach(p => atheriaHudBanniere(p, genre, sur, titre, texte))
}

// Petite icône d'action au-dessus de la barre d'objets, à la place du texte gris de la barre d'action.
// icone : identifiant d'objet ; couleur : vert, rouge, ambre ou rien ; progres : 0 à 1 pour une barre, facultatif.
function atheriaHudAction(joueur, icone, texte, couleur, progres) {
  var d = { t: 'action', icone: icone || '', texte: texte, couleur: couleur || '' }
  if (progres != null && progres >= 0) d.progres = progres
  atheriaHud(joueur, d)
}

// La même, demandée par le joueur (/objets_perdus, bouton de l'inventaire) : l'inventaire se ferme pour qu'elle se voie
function atheriaHudActionDemandee(joueur, icone, texte, couleur) {
  atheriaHud(joueur, { t: 'action', icone: icone || '', texte: texte, couleur: couleur || '', i: true })
}

// Nouvelle note du carnet (bout de papier à gauche de l'écran). Une note demandée par le joueur (/titres, /decouvertes,
// boutons de l'inventaire) passe tout de suite, même pendant la découverte progressive : atheriaHudNoteDemandee.
function atheriaHudNoteDemandee(joueur, titre, texte, compte) {
  atheriaHud(joueur, { t: 'note', titre: titre, texte: texte, compte: compte || '', i: true })
}

function atheriaHudNote(joueur, titre, texte, compte) {
  atheriaHud(joueur, { t: 'note', titre: titre, texte: texte, compte: compte || '' })
}
