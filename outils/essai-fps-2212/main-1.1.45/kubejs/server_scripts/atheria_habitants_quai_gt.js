// Atheria - habitants d'ambiance : quai de la barge, Grande-Terre (Mika 01/12 : « peuple les autres lieux »).
// Moteur : atheria_habitants.js. Repères relevés sur la carte gelée 40107 (outils/relever.py), fiche écrite par outils/fiches.py.
// Tuables partout, de retour le lendemain ; ils ripostent.
atheriaHabitantsVille('quai_gt', {
  zone: [3030, -722, 3118, -659],
  murs: [],
  rayon: 90,
  // les infectés ne s'en prennent pas à eux (ils savent se cacher) ; les joueurs, si
  monstres: false,
  rondeHorde: 'ronde:r_tour',
  reperes: {
    atelier_01: [3055, 66, -700, 270],
    atelier_02: [3059, 66, -687, 270],
    atelier_03: [3073, 66, -687, 270],
    atelier_04: [3103, 64, -699, 180],
    atelier_05: [3104, 65, -698, 90],
    eau_01: [3070, 63, -710, 270],
    place_01: [3074, 66, -698],
    place_02: [3069, 66, -702],
    place_03: [3078, 66, -693],
    place_04: [3078, 66, -703],
    place_05: [3068, 66, -694],
    place_06: [3063, 66, -698],
    place_07: [3086, 64, -697],
    place_08: [3060, 66, -704],
    place_09: [3079, 66, -683],
    place_10: [3090, 64, -692],
    place_11: [3074, 66, -678],
    place_12: [3054, 66, -692],
    place_13: [3095, 64, -698],
    place_14: [3065, 66, -677],
    porte_01: [3051, 66, -705, 0],
    porte_02: [3106, 64, -696, 180],
    r_tour_01: [3101, 64, -689],
    r_tour_02: [3096, 64, -673],
    r_tour_03: [3081, 64, -671],
    r_tour_04: [3062, 66, -671],
    r_tour_05: [3047, 67, -678],
    r_tour_06: [3042, 68, -689],
    r_tour_07: [3047, 67, -699],
    siege_01: [3051, 66, -703, 270],
    siege_02: [3058, 66, -685, 270],
    siege_03: [3060, 66, -686, 0],
    siege_04: [3062, 67, -685, 90],
    siege_05: [3064, 66, -686, 0],
    siege_06: [3066, 67, -685, 90],
    siege_07: [3067, 66, -686, 0],
    siege_08: [3068, 66, -685, 270],
    siege_09: [3070, 66, -686, 0],
    siege_10: [3072, 67, -685, 90]
  },
  metiers: {
    pecheur: { matin: 'travail:eau', journee: 'travail:eau', soir: 'poste:siege', nuit: 'dormir:place', abri: 'place' },
    travail: { matin: 'poste:siege', journee: 'travail:atelier', soir: 'poste:siege', nuit: 'dormir:place', abri: 'place' }
  },
  // [id, prénom, skin unique, métier, arme (facultatif)]
  habitants: [
    ['q01', 'Oili', 'passeur_04_batelier_quai', 'pecheur', 'couteau'],
    ['q02', 'Samianti', 'passeur_05_porteuse_quai', 'travail', 'baton']
  ]
})
