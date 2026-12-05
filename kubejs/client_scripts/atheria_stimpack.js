// Atheria - stimpack militaire : son effet d'origine est remplacé côté serveur (server_scripts/atheria_stimpack.js).
// Ici on empêche seulement le client de lancer l'animation et l'effet d'origine ; le clic part quand même au serveur.
ItemEvents.rightClicked('militaristic_armor:stimpack', event => { event.success() })
