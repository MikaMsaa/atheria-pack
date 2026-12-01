// Atheria - habitants d'ambiance : péage de Bacar B. (Coupeurs de route) (Mika 01/12 : « peuple les autres lieux »).
// Moteur : atheria_habitants.js. Repères relevés sur la carte gelée 40107 (outils/relever.py), fiche écrite par outils/fiches.py.
// Tuables partout, de retour le lendemain ; ils ripostent.
atheriaHabitantsVille('peage', {
  zone: [1571, -84, 1657, -11],
  murs: [],
  rayon: 90,
  // les infectés ne s'en prennent pas à eux (ils savent se cacher) ; les joueurs, si
  monstres: false,
  rondeHorde: 'ronde:r_tour',
  reperes: {
    abri_01: [1608, 69, -62],
    abri_02: [1611, 69, -64],
    atelier_01: [1600, 69, -52, 270],
    atelier_02: [1601, 69, -50, 180],
    atelier_03: [1600, 69, -46, 270],
    atelier_04: [1602, 69, -45, 90],
    atelier_05: [1600, 69, -44, 270],
    atelier_06: [1601, 70, -42, 180],
    atelier_07: [1600, 69, -41, 270],
    atelier_08: [1602, 69, -40, 90],
    atelier_09: [1600, 69, -39, 270],
    atelier_10: [1601, 70, -37, 180],
    atelier_11: [1600, 69, -36, 270],
    atelier_12: [1602, 69, -35, 90],
    atelier_13: [1600, 69, -34, 270],
    atelier_14: [1602, 69, -33, 90],
    atelier_15: [1600, 69, -32, 270],
    atelier_16: [1602, 69, -31, 90],
    feu_01: [1616, 70, -63, 270],
    feu_02: [1617, 69, -64, 315],
    feu_03: [1617, 70, -62, 225],
    place_01: [1609, 69, -51],
    place_02: [1592, 69, -42],
    place_03: [1592, 69, -33],
    place_04: [1593, 69, -54],
    place_05: [1622, 69, -40],
    place_06: [1588, 69, -47],
    place_07: [1587, 69, -38],
    place_08: [1605, 69, -23],
    place_09: [1622, 69, -51],
    place_10: [1623, 69, -32],
    place_11: [1626, 69, -45],
    place_12: [1593, 69, -24],
    place_13: [1583, 69, -43],
    place_14: [1618, 69, -23],
    r_tour_01: [1645, 69, -48],
    r_tour_02: [1640, 69, -34],
    r_tour_03: [1625, 69, -25],
    r_tour_04: [1591, 70, -63],
    r_tour_05: [1606, 69, -72],
    r_tour_06: [1625, 70, -72],
    r_tour_07: [1640, 69, -63],
    siege_01: [1607, 69, -66, 270],
    siege_02: [1615, 70, -48, 270],
    siege_03: [1615, 70, -42, 270],
    siege_04: [1615, 70, -36, 270],
    siege_05: [1615, 70, -30, 270]
  },
  metiers: {
    garde: { garde: true, tempete: true, matin: 'poste:r_tour', journee: 'ronde:r_tour', soir: 'poste:feu', nuit: 'ronde:r_tour', horde: 'ronde:r_tour' },
    vendeur: { matin: 'poste:atelier', journee: 'poste:atelier', soir: 'poste:feu', nuit: 'dormir:abri' },
    guetteur: { garde: true, tempete: true, matin: 'dormir:abri', journee: 'poste:place', soir: 'ronde:r_tour', nuit: 'ronde:r_tour', horde: 'ronde:r_tour' }
  },
  // [id, prénom, skin unique, métier, arme (facultatif)]
  habitants: [
    ['p01', 'Chadhuli', 'coupeur_27_peager_barriere', 'garde', 'hachette'],
    ['p02', 'Mouna', 'coupeur_28_compteuse_peage', 'vendeur', 'couteau'],
    ['p03', 'Gros Djamal', 'coupeur_29_gros_bras_peage', 'garde', 'hache'],
    ['p04', 'Souf', 'coupeur_30_guetteur_peage', 'guetteur', 'pistolet']
  ]
})
