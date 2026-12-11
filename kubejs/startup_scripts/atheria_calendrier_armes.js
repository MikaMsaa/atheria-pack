// Atheria - calendrier des armes lourdes (Mika 27/11, lot gameplay 1) : les armes trop fortes pour le début de la saison
// sont cachées de JEI, retirées du butin et de l'établi d'armurier, et ne tirent pas, jusqu'à leur date d'arrivée.
// Une vague arrive chaque dimanche à 21 h, heure de Paris (lundi 0 h à La Réunion), en même temps que l'événement de la
// semaine, à partir du deuxième dimanche : 8, 15 et 22 jours après l'ouverture (atheria_saison.js ; ouverture le samedi
// 26/12/2026, donc les dimanches 3/1, 10/1 et 17/1/2027). Avant le 11/12 les dates étaient écrites ici en dur et restées
// sur l'ancienne ouverture du 19/12 : la première vague serait arrivée le lendemain de l'ouverture.
// Lu par server_scripts/atheria_armes_lourdes.js et client_scripts/atheria_armes_lourdes.js.
// Le retrait de l'établi s'applique au redémarrage quotidien du serveur (4 h), le reste immédiatement.
global.ATHERIA_ARMES_LOURDES = [
  // [jours après l'ouverture, armes, nom de la vague annoncé à la radio] ; le nombre de jours devient juste en dessous
  // la date d'arrivée en millisecondes (comparable à Date.now())
  [8, ['tacz:m249', 'tacz:rpk', 'tacz:fn_evolys', 'tacz:aa12'], 'mitrailleuses légères et fusil à pompe automatique'],
  [15, ['tacz:ai_awp', 'tacz:m95', 'tacz:m107'], 'fusils de précision lourds'],
  [22, ['tacz:rpg7', 'tacz:m320', 'tacz:minigun'], 'lance-roquettes, lance-grenades et minigun']
].map(v => [global.atheriaSaisonDate(v[0]), v[1], v[2]])

// armes encore verrouillées à l'instant « ms » (Date.now() par défaut)
global.atheriaArmesVerrouillees = function (ms) {
  var t = ms == null ? Date.now() : ms, liste = []
  global.ATHERIA_ARMES_LOURDES.forEach(v => { if (t < v[0]) v[1].forEach(id => liste.push(id)) })
  return liste
}
