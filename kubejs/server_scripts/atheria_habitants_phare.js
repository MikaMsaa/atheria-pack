// Atheria - habitants d'ambiance : phare de la pointe de Longoni (Mika 01/12 : « peuple les autres lieux »).
// Moteur : atheria_habitants.js. Repères relevés sur la carte gelée 40107 (outils/relever.py), fiche écrite par outils/fiches.py.
// Tuables partout, de retour le lendemain ; ils ripostent.
atheriaHabitantsVille('phare', {
  zone: [2888, -2955, 2950, -2893],
  murs: [],
  rayon: 90,
  // les infectés ne s'en prennent pas à eux (ils savent se cacher) ; les joueurs, si
  monstres: false,
  rondeHorde: 'ronde:r_tour',
  reperes: {
    abri_01: [2930, 65, -2921],
    abri_02: [2932, 70, -2919],
    abri_03: [2931, 65, -2912],
    abri_04: [2936, 69, -2918],
    atelier_01: [2900, 70, -2916, 270],
    atelier_02: [2913, 75, -2920, 270],
    atelier_03: [2914, 74, -2925, 270],
    atelier_04: [2914, 75, -2915, 270],
    atelier_05: [2916, 75, -2926, 0],
    atelier_06: [2918, 75, -2930, 0],
    atelier_07: [2919, 75, -2928, 90],
    atelier_08: [2921, 75, -2908, 270],
    place_01: [2909, 71, -2929],
    place_02: [2913, 74, -2934],
    place_03: [2908, 71, -2921],
    place_04: [2921, 73, -2937],
    place_05: [2903, 70, -2925],
    place_06: [2909, 71, -2913],
    place_07: [2933, 66, -2927],
    place_08: [2930, 65, -2935],
    place_09: [2908, 71, -2937],
    place_10: [2916, 74, -2941],
    place_11: [2924, 74, -2943],
    place_12: [2938, 66, -2931],
    place_13: [2903, 70, -2910],
    place_14: [2903, 70, -2941],
    porte_01: [2920, 75, -2925, 180],
    porte_02: [2934, 69, -2914, 0],
    r_tour_01: [2925, 72, -2908],
    siege_01: [2916, 75, -2905, 270],
    siege_02: [2918, 75, -2905, 270],
    siege_03: [2920, 75, -2905, 270]
  },
  metiers: {
    travail: { matin: 'poste:siege', journee: 'travail:atelier', soir: 'poste:siege', nuit: 'dormir:abri' },
    guetteur: { garde: true, tempete: true, matin: 'dormir:abri', journee: 'poste:porte', soir: 'ronde:r_tour', nuit: 'ronde:r_tour', horde: 'ronde:r_tour' }
  },
  // [id, prénom, skin unique, métier, arme (facultatif)]
  habitants: [
    ['p01', 'Vieux Madi', 'phare_01_gardien', 'travail', 'harpon'],
    ['p02', 'Zaïnaba', 'phare_02_guetteuse_phare', 'guetteur', 'pistolet']
  ]
})
