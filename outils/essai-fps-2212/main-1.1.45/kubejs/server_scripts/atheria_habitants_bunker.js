// Atheria - habitants d'ambiance : bunker de la PAF (Mika 01/12 : « peuple les autres lieux »).
// Moteur : atheria_habitants.js. Repères relevés sur la carte gelée 40107 (outils/relever.py), fiche écrite par outils/fiches.py.
// Refuge : invulnérables dans le camp, tuables dehors.
atheriaHabitantsVille('bunker', {
  zone: [433, -4873, 529, -4769],
  murs: [[441, -4865, 521, -4777]],
  rayon: 90,
  rondeHorde: 'ronde:r_tour',
  reperes: {
    abri_01: [462, 105, -4824],
    abri_02: [464, 105, -4820],
    abri_03: [466, 105, -4817],
    couche_01: [445, 112, -4840],
    couche_02: [446, 111, -4804],
    couche_03: [446, 112, -4801],
    couche_04: [447, 112, -4837],
    couche_05: [447, 112, -4832],
    couche_06: [450, 111, -4793],
    couche_07: [455, 111, -4781],
    couche_08: [458, 111, -4783],
    place_01: [484, 108, -4849],
    place_02: [475, 109, -4849],
    place_03: [493, 108, -4849],
    place_04: [488, 108, -4854],
    place_05: [481, 108, -4856],
    place_06: [466, 110, -4836],
    place_07: [470, 110, -4853],
    place_08: [497, 108, -4854],
    place_09: [463, 111, -4843],
    place_10: [475, 108, -4859],
    place_11: [502, 108, -4849],
    place_12: [492, 108, -4859],
    place_13: [485, 108, -4861],
    place_14: [462, 110, -4831],
    porte_01: [467, 109, -4825, 270],
    r_tour_01: [517, 108, -4825],
    r_tour_02: [512, 108, -4807],
    r_tour_03: [497, 108, -4796],
    r_tour_04: [478, 109, -4796],
    r_tour_05: [463, 110, -4807],
    r_tour_06: [458, 110, -4825],
    r_tour_07: [478, 109, -4853],
    r_tour_08: [512, 107, -4842]
  },
  metiers: {
    garde: { garde: true, tempete: true, matin: 'poste:porte', journee: 'ronde:r_tour', soir: 'poste:porte', nuit: 'ronde:r_tour', horde: 'ronde:r_tour' },
    guetteur: { garde: true, tempete: true, matin: 'dormir:couche', journee: 'poste:porte', soir: 'ronde:r_tour', nuit: 'ronde:r_tour', horde: 'ronde:r_tour' },
    travail: { matin: 'poste:place', journee: 'travail:place', soir: 'poste:place', nuit: 'dormir:couche' }
  },
  // [id, prénom, skin unique, métier, arme (facultatif)]
  habitants: [
    ['b01', 'Sergent Houmadi', 'garde_20_chef_poste_bunker', 'garde', 'pistolet'],
    ['b02', 'Antoya', 'garde_21_sentinelle_bunker', 'garde', 'pistolet'],
    ['b03', 'Kamardine', 'garde_22_sentinelle_grille', 'guetteur', 'pistolet'],
    ['b04', 'Fatouma', 'garde_23_radio_bunker', 'travail', 'pistolet'],
    ['b05', 'Ridjali', 'garde_24_patrouilleur_bunker', 'garde', 'pistolet'],
    ['b06', 'Mnémoi', 'garde_25_mecano_bunker', 'travail', 'pioche']
  ]
})
