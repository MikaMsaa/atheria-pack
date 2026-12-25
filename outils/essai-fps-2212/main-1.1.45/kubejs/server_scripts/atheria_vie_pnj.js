// Atheria - vie des PNJ au repos (Mika 5/12 : « exploite bien les emotes et place-les correctement pour chaque situation,
// les PNJ peuvent faire des emotes même sans qu'on interagisse avec eux, fais en sorte que ça soit cohérent »).
// Bibliothèque partagée par les habitants des villes (atheria_habitants.js) et les PNJ de l'histoire (atheria_pnj_ambiance.js).
// Règles :
//  - un geste va avec ce que fait le PNJ là où il est (poste, travail, repas, feu, file, abri), avec l'heure (matin, soir,
//    nuit), le temps (pluie, tempête) et son métier (skin : forgeronne, aiguiseur, lingère, vieux, guetteur...) ;
//  - deux sortes : une ACTIVITÉ longue (cuisiner, forger, manger, guetter, 8 à 20 s) ou un GESTE court joué une seule fois ;
//  - jamais deux fois de suite le même geste chez un PNJ (ses 4 derniers sont exclus), et jamais le même geste que son
//    voisin dans les 15 dernières secondes (Mika 3/12 : un PNJ qui répète la même emote, ce n'est pas naturel) ;
//  - conversations : un PNJ qui parle se tourne vers le voisin le plus proche, qui lui répond d'un geste ; au feu du soir,
//    quand l'un chante ou joue, les autres tapent dans les mains ou écoutent ;
//  - un joueur qui s'approche : un regard, un signe, la main tendue (réfugiés), la garde (soldats), une fois par minute ;
//  - un PNJ qui se remet à marcher ou se bat arrête aussitôt son geste (jamais d'emote en glissant).
// [emote, durée en ticks (0 = jouée une fois), poids, condition facultative : jour | nuit | matin | soir | pluie | social | groupe]

var VIE_P = {
  garde: {
    pAct: 0.45,
    act: [['regarder_alentour', 160, 3], ['sp_arme_securite', 200, 2], ['sp_attendre', 220, 2], ['visiere', 160, 1, 'jour'], ['sp_longue_vue', 200, 1, 'jour']],
    geste: [['sp_guetter', 0, 3], ['sp_regarder_derriere', 0, 2], ['sp_poings_sur_les_hanches', 0, 2], ['s_essuyer_le_front', 0, 1, 'jour'],
      ['sp_soleil_dans_les_yeux', 0, 1, 'jour'], ['bailler', 0, 1], ['sp_s_ennuyer', 0, 1], ['sp_secouer_poussiere', 0, 1],
      ['avoir_froid', 0, 2, 'pluie'], ['sp_regarder_le_ciel', 0, 1, 'nuit'], ['sp_parler_a_voix_basse', 0, 1, 'social']],
    accueil: ['sp_guetter', 'sp_arme_securite', 'sp_poings_sur_les_hanches']
  },
  garde_nuit: {
    pAct: 0.4,
    act: [['regarder_alentour', 160, 3], ['sp_arme_securite', 200, 2], ['somnoler_assis', 140, 1]],
    geste: [['avoir_froid', 0, 3], ['bailler', 0, 3], ['sp_regarder_le_ciel', 0, 2], ['sp_guetter', 0, 2], ['sp_tousser', 0, 1], ['sp_parler_a_voix_basse', 0, 1, 'social']],
    accueil: ['sp_guetter', 'sp_arme_securite']
  },
  mirador: {
    pAct: 0.6,
    act: [['sp_longue_vue', 220, 4, 'jour'], ['regarder_alentour', 160, 3], ['sp_viser_couche', 200, 1], ['visiere', 160, 2, 'jour'], ['sp_arme_securite', 200, 1]],
    geste: [['sp_guetter', 0, 3], ['sp_soleil_dans_les_yeux', 0, 2, 'jour'], ['sp_montrer_devant', 0, 1], ['avoir_froid', 0, 2, 'nuit'], ['sp_regarder_le_ciel', 0, 1, 'nuit'], ['bailler', 0, 1]],
    accueil: ['sp_guetter']
  },
  tempete: {
    pAct: 0.6,
    act: [['vent_fort', 200, 4]],
    geste: [['sp_secouer_poussiere', 0, 3], ['sp_tousser', 0, 3], ['avoir_froid', 0, 1]],
    accueil: ['sp_guetter']
  },
  abri: {
    pAct: 0.6,
    act: [['trembler_assis', 200, 3], ['assis_genoux_poitrine', 220, 3], ['sp_se_cacher', 160, 2]],
    geste: [['avoir_peur', 0, 2], ['trembler', 0, 2], ['sp_avoir_peur', 0, 2], ['sp_regarder_derriere', 0, 2], ['sp_chut', 0, 1, 'social'], ['sp_prendre_peur', 0, 1], ['sp_calmer', 0, 1, 'social']],
    accueil: ['sp_chut', 'sp_prendre_peur']
  },
  feu: {
    pAct: 0.55,
    act: [['sp_se_chauffer_au_feu', 200, 3], ['sp_assis_au_feu', 300, 3], ['sp_assis_cool', 300, 2], ['aiguiser_assis', 240, 1], ['se_chauffer', 200, 1]],
    geste: [['sp_parler_en_gesticulant', 0, 3, 'social'], ['sp_parler_a_voix_basse', 0, 2, 'social'], ['rire', 0, 2], ['bailler', 0, 1], ['sp_oui_de_la_tete', 0, 1],
      ['sp_s_etirer', 0, 2, 'matin'], ['sp_tousser', 0, 1], ['sp_se_toucher_le_visage', 0, 1]],
    accueil: ['sp_pencher_la_tete', 'sp_faire_signe']
  },
  veillee: {
    pAct: 0.65,
    act: [['sp_assis_au_feu', 320, 4], ['sp_chanter', 260, 2, 'groupe'], ['guitare_assis', 300, 2, 'groupe'], ['sp_se_chauffer_au_feu', 220, 2], ['assis_regarder', 300, 2], ['somnoler_assis', 200, 1, 'nuit']],
    geste: [['rire', 0, 3], ['sp_parler_a_voix_basse', 0, 3, 'social'], ['sp_parler_en_gesticulant', 0, 2, 'social'], ['avoir_froid', 0, 2, 'nuit'], ['bailler', 0, 2], ['sp_regarder_le_ciel', 0, 1, 'nuit']],
    accueil: ['sp_pencher_la_tete', 'sp_faire_signe']
  },
  repas: {
    pAct: 0.65,
    act: [['sp_manger_debout', 200, 3], ['sp_manger_cuillere', 200, 3], ['sp_manger_assis', 240, 2], ['manger', 120, 1]],
    geste: [['sp_boire', 0, 3], ['bien_mange', 0, 2], ['sp_parler_en_gesticulant', 0, 2, 'social'], ['rire', 0, 2], ['sp_oui_de_la_tete', 0, 1]],
    accueil: ['sp_pencher_la_tete']
  },
  file: {
    pAct: 0.45,
    act: [['sp_attendre', 220, 3], ['sp_attendre_adosse_impatiente', 220, 2], ['sp_s_ennuyer', 200, 2], ['attendre', 200, 1]],
    geste: [['sp_montrer_l_heure', 0, 2], ['bailler', 0, 2], ['se_gratter', 0, 1], ['sp_regarder_derriere', 0, 2], ['sp_pencher_la_tete', 0, 1], ['s_essuyer_le_front', 0, 1, 'jour'],
      ['sp_tousser', 0, 1], ['sp_se_gratter_la_tete', 0, 1], ['sp_parler_las', 0, 2, 'social'], ['sp_hausser_les_epaules', 0, 1]],
    accueil: ['sp_regarder_derriere', 'sp_pencher_la_tete']
  },
  file_porte: {
    pAct: 0.55,
    act: [['sp_protester', 220, 3], ['sp_petition', 220, 2], ['mendier_chapeau', 200, 2], ['sp_attendre', 220, 2], ['assis_genoux_poitrine', 220, 1]],
    geste: [['sp_montrer_devant', 0, 2], ['sp_triste', 0, 2], ['sp_tousser', 0, 2], ['sp_refus_en_colere', 0, 1], ['sp_desespoir', 0, 1], ['sp_parler_en_gesticulant', 0, 2, 'social']],
    accueil: ['mendier_chapeau', 'mendier', 'sp_petition']
  },
  blesse: {
    pAct: 0.7,
    act: [['assis_blessure', 300, 4], ['blesse', 200, 2], ['trembler_assis', 200, 1], ['sp_mal_au_ventre', 160, 1]],
    geste: [['sp_tousser', 0, 3], ['sp_nausee', 0, 1], ['mal_de_tete', 0, 2], ['sp_resigne', 0, 1], ['sp_se_bander_le_bras', 0, 1]],
    accueil: ['sp_pencher_la_tete']
  },
  soin: {
    pAct: 0.6,
    act: [['premiers_soins', 200, 3], ['sp_se_laver_mains', 200, 2], ['sp_consulter_tablette', 180, 2], ['sp_ecrire', 140, 2], ['sp_serpilliere', 200, 1]],
    geste: [['sp_reflechir', 0, 2], ['s_essuyer_le_front', 0, 2], ['sp_regarder_derriere', 0, 1], ['sp_calmer', 0, 1, 'social'], ['sp_fatigue', 0, 1, 'soir']],
    accueil: ['sp_pencher_la_tete', 'sp_calmer']
  },
  cuisine: {
    pAct: 0.75,
    act: [['sp_poele', 240, 3], ['sp_couper_legumes', 200, 3], ['touiller_marmite', 240, 3], ['cuisiner', 200, 2], ['sp_essuyer_table', 160, 1]],
    geste: [['s_essuyer_le_front', 0, 3], ['manger', 0, 1], ['sp_tousser', 0, 1], ['sp_se_laver_mains', 0, 1]],
    accueil: ['sp_faire_signe']
  },
  service: {
    pAct: 0.6,
    act: [['sp_servir', 160, 3], ['sp_essuyer_table', 200, 2], ['touiller_marmite', 200, 2]],
    geste: [['sp_poser_plat', 0, 3], ['sp_faire_signe', 0, 2], ['s_essuyer_le_front', 0, 1], ['sp_parler_las', 0, 1, 'social']],
    accueil: ['sp_faire_signe', 'sp_servir']
  },
  atelier: {
    pAct: 0.7,
    act: [['forger', 240, 3], ['sp_cle_molette', 200, 3], ['examiner_objet', 160, 2], ['aiguiser', 200, 2], ['sp_masse', 120, 1]],
    geste: [['forgeron_fatigue', 0, 2], ['s_essuyer_le_front', 0, 3], ['sp_reflechir', 0, 1], ['se_gratter', 0, 1], ['sp_secouer_poussiere', 0, 1]],
    accueil: ['sp_pencher_la_tete']
  },
  mecano: {
    pAct: 0.7,
    act: [['sp_cle_molette', 240, 4], ['sp_reparer_dessous', 300, 1], ['examiner_objet', 160, 2], ['sp_fouiller_dans_un_tas', 160, 1]],
    geste: [['s_essuyer_le_front', 0, 3], ['sp_se_gratter_la_tete', 0, 2], ['sp_reflechir', 0, 1], ['sp_secouer_poussiere', 0, 1]],
    accueil: ['sp_pencher_la_tete']
  },
  etal: {
    pAct: 0.5,
    act: [['marchander', 160, 2], ['compter_billets', 160, 3], ['sp_accoude_devant', 240, 3], ['examiner_objet', 160, 2]],
    geste: [['sp_faire_signe', 0, 2], ['sp_s_ennuyer', 0, 1], ['bailler', 0, 1], ['sp_poings_sur_les_hanches', 0, 1], ['sp_regarder_derriere', 0, 1], ['sp_donner_billets', 0, 1]],
    accueil: ['sp_faire_signe', 'marchander']
  },
  guichet: {
    pAct: 0.55,
    act: [['sp_ecrire', 140, 3], ['sp_consulter_tablette', 200, 3], ['sp_s_ennuyer', 200, 2], ['sp_lire_journal', 220, 1]],
    geste: [['sp_montrer_l_heure', 0, 2], ['bailler', 0, 2], ['sp_hausser_les_epaules', 0, 1], ['sp_taper_sur_la_table', 0, 1], ['sp_parler_las', 0, 2, 'social']],
    accueil: ['sp_montrer_l_heure', 'sp_parler_las']
  },
  champs: {
    pAct: 0.75,
    act: [['sp_faucher', 240, 3], ['sp_fourche', 240, 3], ['sp_creuser_beche', 240, 2], ['deterrer', 120, 2], ['creuser', 160, 1]],
    geste: [['s_essuyer_le_front', 0, 3], ['sp_soleil_dans_les_yeux', 0, 2, 'jour'], ['sp_s_etirer', 0, 2], ['sp_regarder_le_ciel', 0, 1]],
    accueil: ['sp_faire_coucou', 'sp_pencher_la_tete']
  },
  eau: {
    pAct: 0.6,
    act: [['sp_frotter_sol', 220, 3], ['sp_se_laver', 220, 2], ['sp_se_laver_mains', 160, 1], ['sp_repasser', 200, 1]],
    geste: [['s_essuyer_le_front', 0, 2], ['sp_s_etirer', 0, 2], ['sp_parler_en_gesticulant', 0, 2, 'social'], ['rire', 0, 1]],
    accueil: ['sp_pencher_la_tete']
  },
  docks: {
    pAct: 0.65,
    act: [['sp_pelleter', 200, 3], ['pousser', 160, 3], ['sp_fouiller_dans_un_tas', 160, 2], ['sp_fourche', 200, 1]],
    geste: [['s_essuyer_le_front', 0, 3], ['sp_secouer_poussiere', 0, 2], ['sp_montrer_devant', 0, 1], ['sp_parler_en_gesticulant', 0, 2, 'social'], ['sp_s_etirer', 0, 1]],
    accueil: ['sp_pencher_la_tete']
  },
  // lot F (5/12) : la vie à la maison (étages des dortoirs, tentes) et les clients du marché
  logis: {
    pAct: 0.7,
    act: [['balayer', 240, 3], ['sp_serpilliere', 240, 2], ['sp_essuyer_table', 200, 2], ['sp_lire_journal', 260, 2], ['sp_lire_assis', 300, 2], ['sp_assis_detendu', 300, 2],
      ['sp_ecouter_cassette', 240, 1], ['sp_ecrire', 160, 1], ['sp_manger_assis', 220, 1, 'matin'], ['somnoler_assis', 240, 1, 'soir']],
    geste: [['sp_s_etirer', 0, 2], ['bailler', 0, 2], ['sp_boire', 0, 2], ['sp_parler_en_gesticulant', 0, 3, 'social'], ['sp_parler_a_voix_basse', 0, 2, 'social'], ['rire', 0, 1],
      ['s_essuyer_le_front', 0, 1], ['sp_se_toucher_le_visage', 0, 1]],
    accueil: ['sp_pencher_la_tete', 'sp_faire_signe']
  },
  chaland: {
    pAct: 0.5,
    act: [['examiner_objet', 180, 4], ['marchander', 180, 3], ['compter_billets', 140, 2], ['sp_reflechir', 120, 1]],
    geste: [['sp_montrer_devant', 0, 3], ['sp_donner_billets', 0, 2], ['sp_hausser_les_epaules', 0, 2], ['sp_non_de_la_tete', 0, 2], ['sp_oui_de_la_tete', 0, 2],
      ['sp_parler_en_gesticulant', 0, 3, 'social'], ['rire', 0, 1], ['sp_pencher_la_tete', 0, 1]],
    accueil: ['sp_pencher_la_tete', 'sp_faire_signe']
  },
  fouille: {
    pAct: 0.7,
    act: [['sp_fouiller_dans_un_tas', 200, 4], ['deterrer', 120, 2], ['examiner_sol', 160, 2], ['examiner_objet', 160, 2]],
    geste: [['sp_regarder_derriere', 0, 3], ['sp_chercher', 0, 2], ['se_gratter', 0, 1], ['s_essuyer_le_front', 0, 1]],
    accueil: ['sp_regarder_derriere']
  },
  peche: {
    pAct: 0.55,
    act: [['sp_fouiller_dans_un_tas', 160, 2], ['aiguiser_assis', 240, 2], ['sp_assis_cool', 300, 2], ['regarder_au_loin', 160, 2], ['sp_bouteille_message', 120, 1]],
    geste: [['s_essuyer_le_front', 0, 2], ['sp_soleil_dans_les_yeux', 0, 2, 'jour'], ['sp_regarder_le_ciel', 0, 1], ['sp_tousser', 0, 1], ['sp_parler_en_gesticulant', 0, 1, 'social']],
    accueil: ['sp_faire_coucou', 'sp_pencher_la_tete']
  },
  camp: {
    pAct: 0.5,
    act: [['sp_assis_cool', 300, 3], ['assis_genoux_poitrine', 240, 1], ['sp_lire_journal', 240, 1], ['sp_lire_assis', 300, 1], ['sp_fouiller_dans_un_tas', 160, 2], ['sp_repasser', 200, 1]],
    geste: [['sp_parler_en_gesticulant', 0, 3, 'social'], ['sp_parler_a_voix_basse', 0, 2, 'social'], ['bailler', 0, 1], ['se_gratter', 0, 1], ['sp_regarder_derriere', 0, 1],
      ['sp_tousser', 0, 1], ['sp_s_etirer', 0, 2, 'matin'], ['sp_triste', 0, 1], ['sp_secouer_poussiere', 0, 1]],
    accueil: ['sp_pencher_la_tete', 'sp_faire_coucou']
  },
  enfant: {
    pAct: 0.15,
    act: [['assis_regarder', 160, 2], ['jongler', 120, 2], ['sp_se_cacher', 120, 2]],
    geste: [['sp_content', 0, 3], ['roue', 0, 2], ['sp_tomber', 0, 1], ['sp_faire_coucou', 0, 1], ['sp_timide', 0, 1], ['sp_admirer', 0, 1], ['lancer', 0, 2], ['sp_montrer_du_doigt', 0, 1], ['rire', 0, 2]],
    accueil: ['sp_faire_coucou', 'sp_timide', 'sp_admirer']
  },
  attente: {
    pAct: 0.4,
    act: [['sp_attendre', 220, 3], ['sp_assis_cool', 300, 1], ['sp_s_ennuyer', 200, 2]],
    geste: [['bailler', 0, 2], ['se_gratter', 0, 1], ['regarder_au_loin', 0, 2], ['sp_pencher_la_tete', 0, 1], ['sp_hausser_les_epaules', 0, 1], ['reflechir', 0, 1],
      ['sp_se_toucher_le_visage', 0, 1], ['sp_s_etirer', 0, 2, 'matin'], ['sp_parler_en_gesticulant', 0, 1, 'social']],
    accueil: ['sp_pencher_la_tete', 'sp_faire_coucou']
  }
}

// métier lu dans le skin : ajoute ses gestes de travail (seulement au travail, pas au repas, au feu ni à l'abri)
var VIE_METIERS = [
  [/forgeron/, [['forger', 240, 6]]],
  [/aiguiseur/, [['aiguiser', 200, 5], ['aiguiser_assis', 240, 3]]],
  [/soudeur|mecano|ferrailleur/, [['sp_cle_molette', 220, 4]]],
  [/couturiere|brodeuse|tisserande|fileuse/, [['sp_ciseaux', 200, 5]]],
  [/lingere|lavandiere/, [['sp_repasser', 220, 4], ['sp_frotter_sol', 200, 3]]],
  [/vieux|vieille|ancien/, [['sp_appuye_canne', 240, 4]]],
  [/puisatier/, [['sp_creuser_beche', 220, 5]]],
  [/bucheron|ramasseuse_bois|charretier/, [['sp_coup_de_hache', 200, 4]]],
  [/cultivat|cueilleu|bergere|grainetiere/, [['sp_faucher', 240, 3], ['sp_fourche', 240, 3]]],
  [/institutrice|instituteur/, [['sp_expliquer_tableau', 240, 5]]],
  [/cantiniere|cuisinier/, [['sp_poele', 240, 3]]],
  [/guetteu|mirador|sentinelle/, [['sp_longue_vue', 220, 4, 'jour']]],
  [/infirmi|sage_femme|guerisseuse|medecin/, [['premiers_soins', 200, 3], ['sp_se_laver_mains', 200, 3]]],
  [/armuriere/, [['sp_recharger', 160, 3], ['sp_recharger_pistolet', 120, 3]]],
  [/chiffonnier|recuperatrice/, [['sp_fouiller_dans_un_tas', 200, 4]]],
  [/docker|grutier|cariste|manutention|elingueur/, [['pousser', 160, 3]]],
  [/caporal|sergent|veterane/, [['sp_expliquer_table', 200, 2]]]
]
var VIE_TRAVAIL = { garde: 1, garde_nuit: 1, mirador: 1, atelier: 1, mecano: 1, etal: 1, guichet: 1, champs: 1, eau: 1, docks: 1, fouille: 1, peche: 1, camp: 1, attente: 1, soin: 1, cuisine: 1, service: 1 }
// réponses d'un voisin à qui on parle, et réactions d'un public au feu
var VIE_REPONSES = ['sp_oui_de_la_tete', 'rire', 'sp_hausser_les_epaules', 'sp_non_de_la_tete', 'sp_pencher_la_tete', 'sp_reflechir', 'sp_pas_compris']
var VIE_PUBLIC = [['sp_taper_dans_les_mains', 3], ['assis_regarder', 2], ['rire', 1]]
var VIE_R = { recents: {}, ms: 0 }

function atheriaVieMaintenant(server) { return server.tickCount * 50 }

// conditions du moment : jour / nuit / matin / soir / pluie
function atheriaVieConditions(level, ent, moment) {
  var c = { jour: moment == 'matin' || moment == 'journee', nuit: moment == 'nuit', matin: moment == 'matin', soir: moment == 'soir', pluie: false }
  try { c.pluie = level.isRaining() && level.canSeeSky(ent.blockPosition()) } catch (x) {}
  return c
}

function atheriaVieTirer(liste, etat, interdits, cond) {
  var ok = [], tot = 0
  for (var i = 0; i < liste.length; i++) {
    var l = liste[i], c = l[3]
    if (c && c != 'social' && c != 'groupe' && !cond[c]) continue
    if (etat.derniers.indexOf(l[0]) >= 0 || interdits[l[0]]) continue
    ok.push(l); tot += l[2]
  }
  if (!ok.length) return null
  var r = Math.random() * tot
  for (var j = 0; j < ok.length; j++) { r -= ok[j][2]; if (r <= 0) return ok[j] }
  return ok[ok.length - 1]
}

// gestes joués par les voisins (moins de 8 blocs) dans les 15 dernières secondes : pas deux fois le même côte à côte
function atheriaVieInterdits(groupe, ent, now) {
  var l = VIE_R.recents[groupe] || [], garde = [], interdits = {}
  for (var i = 0; i < l.length; i++) {
    if (now - l[i].t > 15000) continue
    garde.push(l[i])
    var dx = l[i].x - ent.x, dz = l[i].z - ent.z
    if (dx * dx + dz * dz < 64) interdits[l[i].e] = true
  }
  VIE_R.recents[groupe] = garde
  return interdits
}

function atheriaVieNoter(groupe, ent, emote, now) {
  (VIE_R.recents[groupe] = VIE_R.recents[groupe] || []).push({ x: ent.x, z: ent.z, e: emote, t: now })
}

function atheriaVieTourner(ent, x, z) {
  try {
    var lacet = Math.atan2(-(x - ent.x), z - ent.z) * 180 / Math.PI
    ent.setPositionAndRotation(ent.x, ent.y, ent.z, lacet, 0); ent.setYHeadRot(lacet)
    if (typeof pnjqTourner === 'function') pnjqTourner(ent, lacet)   // 8/12 : sinon le corps ne suit pas (Easy NPC)
  } catch (x2) {}
}

function atheriaVieJouer(ent, etat, groupe, emote, duree, now) {
  if (typeof atheriaEmoteJouer != 'function') return
  atheriaEmoteJouer(ent, emote, duree, 0)
  etat.derniers.push(emote); if (etat.derniers.length > 4) etat.derniers.shift()
  etat.fin = now + (duree > 0 ? duree * 50 : 4000)
  etat.joue = duree > 0
  atheriaVieNoter(groupe, ent, emote, now)
}

// état de vie d'un PNJ (gardé par l'appelant, une entrée par PNJ)
function atheriaVieEtat(table, id) {
  return table[id] = table[id] || { prochain: 0, fin: 0, joue: false, derniers: [], vus: {} }
}

// Le PNJ se remet en marche, se bat ou fuit : on coupe le geste en cours (sinon il glisse en jouant son emote).
function atheriaVieBouge(ent, etat, now) {
  if (!etat || !etat.joue || now >= etat.fin) return
  etat.joue = false; etat.fin = now
  if (typeof atheriaEmoteJouer == 'function') atheriaEmoteJouer(ent, 'stop', 0, 0)
}

// Un tour de vie pour un PNJ arrivé à sa place.
//  profil : nom dans VIE_P ; skin : nom du skin (métier) ; voisins : entités proches possibles pour une conversation ;
//  groupe : nom partagé par les PNJ d'un même lieu (ville) pour éviter les gestes en double.
function atheriaVieTour(o) {
  var ent = o.ent, etat = o.etat, now = o.now, P = VIE_P[o.profil] || VIE_P.attente
  if (now < etat.fin) return
  var cond = atheriaVieConditions(o.level, ent, o.moment)
  // un joueur s'approche (moins de 6 blocs) : un regard ou un signe, une fois par minute et par joueur
  if (o.joueurs !== false) {
    try {
      var p = o.level.getNearestPlayer(ent, 6)
      if (p && !p.isSpectator() && !p.isCreative()) {
        var u = '' + p.uuid
        if (!etat.vus[u] || now - etat.vus[u] > 60000) {
          etat.vus[u] = now
          var acc = P.accueil.filter(a => etat.derniers.indexOf(a) < 0)
          if (acc.length) {
            atheriaVieTourner(ent, p.x, p.z)
            atheriaVieJouer(ent, etat, o.groupe, acc[Math.floor(Math.random() * acc.length)], 0, now)
            etat.prochain = now + 8000 + Math.floor(Math.random() * 6000)
            return
          }
        }
      }
    } catch (x) {}
  }
  if (now < etat.prochain) return
  // premier geste en arrivant le matin : on s'étire ou on bâille
  var interdits = atheriaVieInterdits(o.groupe, ent, now), choix = null, act = false
  if (cond.matin && !etat.reveil && VIE_TRAVAIL[o.profil]) {
    etat.reveil = true
    choix = atheriaVieTirer([['sp_s_etirer', 0, 2], ['bailler', 0, 2]], etat, interdits, cond)
  }
  if (!cond.matin) etat.reveil = false
  if (!choix) {
    act = Math.random() < P.pAct
    var liste = act ? P.act : P.geste
    if (act && VIE_TRAVAIL[o.profil] && o.skin) {
      liste = liste.slice()
      VIE_METIERS.forEach(m => { if (m[0].test(o.skin)) liste = liste.concat(m[1]) })
    }
    choix = atheriaVieTirer(liste, etat, interdits, cond) || atheriaVieTirer(act ? P.geste : P.act, etat, interdits, cond)
  }
  if (!choix) return
  var duree = choix[1] > 0 ? choix[1] + Math.floor(Math.random() * 60) : 0
  atheriaVieJouer(ent, etat, o.groupe, choix[0], duree, now)
  etat.prochain = duree > 0 ? now + duree * 50 + 4000 + Math.floor(Math.random() * 6000) : now + 12000 + Math.floor(Math.random() * 16000)
  // conversation : on se tourne vers le voisin libre le plus proche (3,5 blocs), qui répond 2 s plus tard
  if (choix[3] == 'social' && o.voisins) {
    var b = atheriaVieVoisin(o, 3.5, now)
    if (b) {
      atheriaVieTourner(ent, b.ent.x, b.ent.z); atheriaVieTourner(b.ent, ent.x, ent.z)
      b.etat.fin = now + 6000; b.etat.prochain = now + 14000 + Math.floor(Math.random() * 10000)
      var rep = VIE_REPONSES.filter(r => b.etat.derniers.indexOf(r) < 0)
      var rp = rep[Math.floor(Math.random() * rep.length)] || 'sp_oui_de_la_tete'
      ent.server.scheduleInTicks(40, () => { try { if (b.ent.isAlive()) atheriaVieJouer(b.ent, b.etat, o.groupe, rp, 0, atheriaVieMaintenant(ent.server)) } catch (x) {} })
    }
  }
  // au feu, quelqu'un chante ou joue : les voisins (4,5 blocs, 4 au plus) écoutent ou tapent dans les mains
  if (choix[3] == 'groupe' && o.voisins) {
    for (var k = 0; k < 4; k++) {
      var c = atheriaVieVoisin(o, 4.5, now)
      if (!c) break
      var pub = atheriaVieTirer(VIE_PUBLIC.map(x => [x[0], duree, x[1]]), c.etat, {}, cond) || ['assis_regarder', duree]
      atheriaVieTourner(c.ent, ent.x, ent.z)
      atheriaVieJouer(c.ent, c.etat, o.groupe, pub[0], pub[0] == 'rire' ? 0 : duree, now)
      c.etat.prochain = etat.prochain + Math.floor(Math.random() * 4000)
    }
  }
}

// voisin libre le plus proche : o.voisins = [{ ent, etat }]
function atheriaVieVoisin(o, rayon, now) {
  var best = null, bd = rayon * rayon
  for (var i = 0; i < o.voisins.length; i++) {
    var v = o.voisins[i]
    if (!v.ent || v.ent == o.ent || !v.ent.isAlive() || now < v.etat.fin) continue
    var d = v.ent.distanceToSqr(o.ent)
    if (d < bd) { bd = d; best = v }
  }
  return best
}

// Quel profil pour un habitant : ce qu'il fait (sorte:groupe de son emploi du temps), son métier, le moment, l'alerte.
function atheriaVieProfilHabitant(m, sorte, groupe, moment, alerte, skin) {
  var g = String(groupe || '')
  if ((alerte.horde || alerte.tempete) && (sorte == 'abri' || g == 'abri' || g == 'cache')) return 'abri'
  if (sorte == 'couche') return 'sommeil'
  if (m.enfant || sorte == 'jeu') return 'enfant'
  if (alerte.tempete && m.garde) return 'tempete'
  if (/feu/.test(g)) return moment == 'soir' || moment == 'nuit' ? 'veillee' : 'feu'
  if (sorte == 'repas' || /cantine|repas/.test(g)) return 'repas'
  if (sorte == 'file') return /porte/.test(g) ? 'file_porte' : 'file'
  if (/lit|couche/.test(g) && sorte == 'poste') return 'blesse'
  if (/infirmerie|soin/.test(g)) return 'soin'
  if (/service/.test(g)) return 'service'
  if (/cuisine|fourneau/.test(g)) return 'cuisine'
  if (/mirador|guet|tour|c40guet/.test(g)) return 'mirador'
  if (/atelier|forge|groupes/.test(g)) return /mecano|technicien/.test(skin) || /groupes/.test(g) ? 'mecano' : 'atelier'
  if (/chaland|client/.test(g)) return 'chaland'
  if (/logis|foyer/.test(g)) return 'logis'
  if (/etal|magasin|marche/.test(g)) return 'etal'
  if (/guichet|bureau/.test(g)) return 'guichet'
  if (/champs|foin|grange/.test(g)) return 'champs'
  if (/eau/.test(g) && sorte == 'travail') return 'eau'
  if (/portique|entrepot|docks/.test(g)) return 'docks'
  if (/fouille/.test(g)) return 'fouille'
  if (/pecheur|poisson/.test(skin) && sorte == 'travail') return 'peche'
  if (m.garde || /sas|porte|barrage|poste_|entree|quai_exec|garnison|mur|prison|digue/.test(g)) return moment == 'nuit' ? 'garde_nuit' : 'garde'
  if (/camp|place|tente|refugies|cour|siege/.test(g)) return 'camp'
  return 'attente'
}

// Dormeur (sorte « couche ») : couché en continu sur son couchage, sans salut ni tirage. Une emote n'est envoyée qu'aux
// joueurs à portée : chacun la reçoit à son arrivée (ou quand le dormeur vient de réapparaître), puis elle est relancée
// pour lui seul avant sa fin (10 min). Le dormeur ne se relève donc pour personne. Au matin, atheriaVieBouge l'arrête.
function atheriaVieDormir(ent, etat, now) {
  try {
    var js = ent.server.getPlayerList().getPlayers(), portee = typeof ATHERIA_EMOTE_PORTEE != 'undefined' ? ATHERIA_EMOTE_PORTEE : 64
    if (etat.dodoEnt != ent.getId()) { etat.dodoEnt = ent.getId(); etat.dodo = {} }
    for (var i = 0; i < js.size(); i++) {
      var p = js.get(i), u = '' + p.uuid
      if (p.level != ent.level || p.distanceToSqr(ent) > portee * portee) { delete etat.dodo[u]; continue }
      if (etat.dodo[u] && now < etat.dodo[u]) continue
      p.sendData('atheria_emote', { id: ent.getId(), e: 'sp_dormir', d: 12000, l: 0 })
      etat.dodo[u] = now + 11500 * 50
    }
  } catch (x) {}
  etat.fin = now + 6000; etat.joue = true
}

// Appelé par atheria_habitants.js pour un habitant arrivé à son repère (ou un enfant au bout de sa course).
function atheriaVieHabitant(v, h, ent, ents, sorte, groupe, moment, alerte, level, now, e) {
  e.vie = e.vie || {}
  var etat = atheriaVieEtat(e.vie, h[0])
  var voisins = []
  for (var k in ents) { if (ents[k] && k != h[0]) voisins.push({ ent: ents[k], etat: atheriaVieEtat(e.vie, k) }) }
  var profil = atheriaVieProfilHabitant(v.metiers[h[3]], sorte, groupe, moment, alerte, String(h[2]))
  if (profil == 'sommeil') { atheriaVieDormir(ent, etat, now); return }
  atheriaVieTour({
    ent: ent, etat: etat, now: now, level: level, moment: moment, groupe: v.nom, voisins: voisins,
    profil: profil, skin: String(h[2])
  })
}

// Ronde : arrivé à un point, un garde s'arrête parfois quelques secondes pour regarder autour. Renvoie la pause (ms) ou 0.
function atheriaVieRonde(v, h, ent, level, moment, now, e) {
  e.vie = e.vie || {}
  var etat = atheriaVieEtat(e.vie, h[0])
  if (now < etat.prochain || Math.random() > 0.35) return 0
  var cond = atheriaVieConditions(level, ent, moment)
  var l = moment == 'nuit'
    ? [['regarder_alentour', 100, 3], ['sp_guetter', 0, 2], ['avoir_froid', 0, 1], ['bailler', 0, 1]]
    : [['regarder_alentour', 100, 3], ['sp_guetter', 0, 3], ['sp_soleil_dans_les_yeux', 0, 1, 'jour'], ['s_essuyer_le_front', 0, 1, 'jour'], ['sp_longue_vue', 120, 1, 'jour']]
  var c = atheriaVieTirer(l, etat, atheriaVieInterdits(v.nom, ent, now), cond)
  if (!c) return 0
  try { ent.getNavigation().stop() } catch (x) {}
  atheriaVieJouer(ent, etat, v.nom, c[0], c[1], now)
  etat.prochain = now + 25000 + Math.floor(Math.random() * 20000)
  return c[1] > 0 ? c[1] * 50 + 500 : 4500
}
