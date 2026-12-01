// Atheria - habitants d'ambiance : quai de la barge, Petite-Terre (Mika 01/12 : « peuple les autres lieux »).
// Moteur : atheria_habitants.js. Repères relevés sur la carte gelée 40107 (outils/relever.py), fiche écrite par outils/fiches.py.
// Tuables partout, de retour le lendemain ; ils ripostent.
atheriaHabitantsVille('quai_pt', {
  zone: [3235, -734, 3321, -672],
  murs: [],
  rayon: 90,
  // les infectés ne s'en prennent pas à eux (ils savent se cacher) ; les joueurs, si
  monstres: false,
  rondeHorde: 'ronde:r_tour',
  reperes: {
    atelier_01: [3249, 66, -697, 270],
    atelier_02: [3261, 66, -711, 270],
    atelier_03: [3263, 66, -697, 270],
    place_01: [3267, 66, -702],
    place_02: [3259, 66, -704],
    place_03: [3267, 65, -691],
    place_04: [3271, 66, -696],
    place_05: [3259, 65, -687],
    place_06: [3265, 65, -684],
    place_07: [3253, 66, -707],
    place_08: [3272, 66, -706],
    place_09: [3272, 65, -687],
    place_10: [3276, 66, -700],
    place_11: [3277, 65, -691],
    place_12: [3250, 64, -686],
    place_13: [3247, 66, -704],
    place_14: [3269, 66, -712],
    porte_01: [3257, 65, -719, 0],
    r_tour_01: [3309, 65, -704],
    r_tour_02: [3304, 65, -694],
    r_tour_03: [3289, 65, -687],
    r_tour_04: [3270, 66, -722],
    r_tour_05: [3289, 65, -722],
    r_tour_06: [3304, 65, -715],
    siege_01: [3248, 66, -695, 270],
    siege_02: [3250, 66, -696, 0],
    siege_03: [3252, 67, -695, 90],
    siege_04: [3254, 66, -696, 0],
    siege_05: [3256, 67, -695, 90],
    siege_06: [3257, 66, -696, 0],
    siege_07: [3257, 66, -717, 270],
    siege_08: [3258, 66, -695, 270],
    siege_09: [3260, 66, -696, 0],
    siege_10: [3261, 66, -694, 180]
  },
  metiers: {
    pecheur: { matin: 'travail:place', journee: 'travail:place', soir: 'poste:siege', nuit: 'dormir:place', abri: 'place' }
  },
  // [id, prénom, skin unique, métier, arme (facultatif)]
  habitants: [
    ['q01', 'Papa Djoumoi', 'passeur_06_batelier_petite_terre', 'pecheur', 'couteau']
  ]
})
