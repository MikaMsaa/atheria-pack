// Atheria - habitants d'ambiance : campement des ruines sur la RN1 (voyageurs) (Mika 01/12 : « peuple les autres lieux »).
// Moteur : atheria_habitants.js. Repères relevés sur la carte gelée 40107 (outils/relever.py), fiche écrite par outils/fiches.py.
// Tuables partout, de retour le lendemain ; ils ripostent.
atheriaHabitantsVille('ruines', {
  zone: [1009, -100, 1084, -29],
  murs: [],
  rayon: 90,
  // les infectés ne s'en prennent pas à eux (ils savent se cacher) ; les joueurs, si
  monstres: false,
  rondeHorde: 'ronde:r_tour',
  reperes: {
    abri_01: [1025, 89, -83],
    abri_02: [1025, 93, -85],
    abri_03: [1021, 95, -83],
    atelier_01: [1042, 103, -68, 270],
    atelier_02: [1047, 103, -68, 270],
    couche_01: [1040, 108, -68],
    couche_02: [1040, 108, -65],
    couche_03: [1040, 108, -60],
    couche_04: [1042, 107, -59],
    couche_05: [1043, 104, -59],
    couche_06: [1045, 104, -69],
    couche_07: [1054, 105, -67],
    couche_08: [1054, 104, -62],
    feu_01: [1043, 103, -66, 270],
    feu_02: [1044, 103, -67, 315],
    feu_03: [1044, 103, -65, 225],
    place_01: [1037, 103, -63],
    place_02: [1037, 103, -72],
    place_03: [1043, 103, -76],
    place_04: [1051, 103, -73],
    place_05: [1032, 103, -68],
    place_06: [1050, 103, -57],
    place_07: [1038, 103, -55],
    place_08: [1032, 103, -59],
    place_09: [1045, 103, -52],
    place_10: [1033, 103, -77],
    place_11: [1039, 103, -81],
    place_12: [1027, 103, -64],
    place_13: [1028, 103, -73],
    place_14: [1057, 103, -76],
    r_tour_01: [1072, 103, -64],
    r_tour_02: [1068, 103, -50],
    r_tour_03: [1055, 103, -41],
    r_tour_04: [1040, 103, -41],
    r_tour_05: [1027, 103, -50],
    r_tour_06: [1027, 103, -79],
    r_tour_07: [1040, 103, -88],
    r_tour_08: [1055, 104, -88],
    r_tour_09: [1068, 104, -79]
  },
  metiers: {
    vendeur: { matin: 'poste:atelier', journee: 'poste:atelier', soir: 'poste:feu', nuit: 'dormir:couche' },
    survivant: { matin: 'poste:feu', journee: 'travail:atelier', soir: 'poste:feu', nuit: 'dormir:couche' }
  },
  // [id, prénom, skin unique, métier, arme (facultatif)]
  habitants: [
    ['r01', 'Colo', 'voyageur_01_colporteur', 'vendeur', 'baton'],
    ['r02', 'Yasmina', 'voyageur_02_marcheuse', 'survivant', 'baton'],
    ['r03', 'Vieux Toiha', 'voyageur_03_vieux_guide', 'survivant', 'hachette']
  ]
})
