// Atheria - habitants d'ambiance : crique des contrebandiers (Passeurs) (Mika 01/12 : « peuple les autres lieux »).
// Moteur : atheria_habitants.js. Repères relevés sur la carte gelée 40107 (outils/relever.py), fiche écrite par outils/fiches.py.
// Tuables partout, de retour le lendemain ; ils ripostent.
atheriaHabitantsVille('crique', {
  zone: [3059, -159, 3135, -86],
  murs: [],
  rayon: 90,
  // les infectés ne s'en prennent pas à eux (ils savent se cacher) ; les joueurs, si
  monstres: false,
  rondeHorde: 'ronde:r_tour',
  reperes: {
    atelier_01: [3089, 64, -113, 270],
    atelier_02: [3090, 64, -114, 0],
    atelier_03: [3090, 64, -111, 180],
    atelier_04: [3089, 64, -109, 270],
    atelier_05: [3091, 64, -112, 180],
    atelier_06: [3092, 64, -109, 270],
    atelier_07: [3093, 64, -113, 270],
    atelier_08: [3093, 64, -110, 270],
    atelier_09: [3094, 64, -108, 180],
    atelier_10: [3106, 64, -125, 0],
    eau_01: [3096, 63, -117, 270],
    eau_02: [3102, 63, -127, 270],
    eau_03: [3103, 63, -129, 270],
    eau_04: [3106, 63, -135, 270],
    eau_05: [3107, 63, -138, 270],
    eau_06: [3108, 63, -142, 270],
    eau_07: [3111, 63, -127, 90],
    eau_08: [3113, 63, -147, 270],
    eau_09: [3114, 63, -132, 180],
    eau_10: [3123, 63, -138, 180],
    feu_01: [3095, 64, -111, 270],
    feu_02: [3096, 64, -112, 315],
    feu_03: [3096, 64, -110, 225],
    place_01: [3100, 64, -105],
    place_02: [3091, 64, -101],
    place_03: [3086, 64, -119],
    place_04: [3104, 64, -111],
    place_05: [3092, 64, -122],
    place_06: [3083, 64, -106],
    place_07: [3097, 64, -98],
    place_08: [3085, 64, -98],
    place_09: [3104, 64, -100],
    place_10: [3108, 64, -106],
    place_11: [3077, 64, -109],
    place_12: [3109, 64, -115],
    place_13: [3078, 64, -118],
    place_14: [3088, 64, -127],
    r_tour_01: [3120, 64, -120],
    r_tour_02: [3116, 64, -106],
    r_tour_03: [3071, 64, -120],
    r_tour_04: [3075, 64, -135],
    r_tour_05: [3088, 64, -144],
    r_tour_06: [3103, 64, -144]
  },
  metiers: {
    travail: { matin: 'poste:feu', journee: 'travail:atelier', soir: 'poste:feu', nuit: 'dormir:place', abri: 'place' },
    guetteur: { garde: true, tempete: true, matin: 'dormir:place', journee: 'poste:place', soir: 'ronde:r_tour', nuit: 'ronde:r_tour', abri: 'place', horde: 'ronde:r_tour' },
    pecheur: { matin: 'travail:eau', journee: 'travail:eau', soir: 'poste:feu', nuit: 'dormir:place', abri: 'place' }
  },
  // [id, prénom, skin unique, métier, arme (facultatif)]
  habitants: [
    ['c01', 'Saïdali', 'passeur_01_contrebandier_caisses', 'travail', 'couteau'],
    ['c02', 'Nasrine', 'passeur_02_guetteuse_crique', 'guetteur', 'pistolet'],
    ['c03', 'Vieux Bé', 'passeur_03_barreur', 'pecheur', 'couteau']
  ]
})
