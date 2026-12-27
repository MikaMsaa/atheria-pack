// Atheria - les PNJ de l'histoire vivent aussi quand on ne leur parle pas (Mika 5/12).
// Chaque personnage a ses gestes à lui, tirés de ce qu'il est et de l'endroit où il est posé : Mzé Chébani à la forge,
// Chef Moula à la poêle, Eniy qui compte ses billets, Kamel avec sa cassette de RnBoi, Rayek qui regarde sa montre...
// Moteur commun : atheria_vie_pnj.js (pas deux fois le même geste, accueil d'un joueur qui s'approche, arrêt s'il bouge).
// On ne joue rien :
//  - si un joueur proche est dans un dialogue ou une cinématique Récit (les emotes du dialogue ont la main) ;
//  - si un joueur est à moins de 4 blocs (il va lui parler) : un geste long en cours est coupé ;
//  - si le PNJ n'est pas à sa place (emmené, en train d'être remis en place) ou bouge ;
//  - personne à moins de 32 blocs : rien n'est calculé.
// Objets-PNJ (terminal, coffre-fort, émetteur, cache) : jamais.

var PNJA_RECIT = null
try { PNJA_RECIT = Java.loadClass('fr.atheria.recit.Protection') } catch (e) {}

// [emote, durée (ticks, 0 = une fois), poids, condition] ; profil : base prise dans VIE_P, complétée par act/geste/accueil
var PNJA = {
  rayon: 32,
  pres: 4,
  etats: {},
  ents: {},
  perso: {
    'dialogue.chef_atelier': { base: 'atelier', act: [['forger', 240, 4], ['examiner_objet', 160, 3], ['sp_expliquer_table', 200, 1]], accueil: ['sp_faire_signe', 'sp_bonjour'] },
    'dialogue.iwania': { base: 'camp', act: [['sp_fouiller_dans_un_tas', 200, 3], ['regarder_au_loin', 200, 4], ['assis_genoux_poitrine', 240, 1]],
      geste: [['sp_triste', 0, 3], ['sp_regarder_derriere', 0, 2], ['sp_se_toucher_le_visage', 0, 2], ['sp_soleil_dans_les_yeux', 0, 2, 'jour']], accueil: ['sp_pencher_la_tete'] },
    'dialogue.angellow': { base: 'attente', act: [['hocher_rythme', 200, 3], ['sp_assis_cool', 300, 2], ['jongler', 120, 1]],
      geste: [['six_seven', 0, 2], ['sp_s_ennuyer', 0, 1], ['rire', 0, 2], ['bailler', 0, 1], ['sp_frimer', 0, 1]], accueil: ['six_seven', 'sp_faire_coucou'] },
    'dialogue.chef_moula': { base: 'cuisine', act: [['sp_poele', 240, 4], ['touiller_marmite', 240, 3], ['sp_couper_legumes', 200, 3]],
      geste: [['manger', 0, 2], ['sp_non_de_la_tete', 0, 1], ['s_essuyer_le_front', 0, 2], ['sp_refus_en_colere', 0, 1]], accueil: ['sp_faire_signe'] },
    'dialogue.routouba': { base: 'blesse', accueil: ['sp_faire_signe'] },
    'dialogue.kamel_morsure': { base: 'blesse', act: [['assis_blessure', 300, 4], ['trembler_assis', 220, 2], ['sp_ecouter_cassette', 200, 1]],
      geste: [['sp_tousser', 0, 3], ['sp_nausee', 0, 2], ['mal_de_tete', 0, 1]], accueil: ['sp_faire_signe'] },
    'dialogue.k2': { base: 'etal', act: [['sp_boxer', 160, 2], ['marchander', 160, 2], ['sp_accoude_devant', 240, 2]],
      geste: [['sp_garde_combat', 0, 3], ['sp_provoquer', 0, 1]], accueil: ['sp_garde_combat'] },
    'dialogue.zaida': { base: 'camp', act: [['sp_ecrire', 140, 2], ['sp_expliquer_table', 200, 2], ['sp_lire_assis', 300, 1], ['sp_essuyer_table', 160, 1]],
      geste: [['sp_poings_sur_les_hanches', 0, 2], ['sp_regarder_derriere', 0, 1], ['sp_reflechir', 0, 2], ['sp_boire', 0, 1]], accueil: ['sp_faire_signe'] },
    'dialogue.skipoutchou': { base: 'soin', accueil: ['sp_faire_signe'] },
    'dialogue.kamel_feu': { base: 'veillee', act: [['sp_assis_au_feu', 320, 4], ['sp_ecouter_cassette', 200, 3], ['sp_se_chauffer_au_feu', 220, 2]],
      geste: [['regarder_au_loin', 0, 2], ['sp_triste', 0, 1], ['avoir_froid', 0, 1, 'nuit'], ['bailler', 0, 1]], accueil: ['sp_faire_signe'] },
    'dialogue.bacar_b': { base: 'garde', act: [['compter_billets', 160, 3], ['sp_accoude_devant', 240, 2], ['sp_arme_securite', 200, 1]],
      geste: [['sp_poings_sur_les_hanches', 0, 2], ['sp_provoquer', 0, 1], ['rire', 0, 2], ['sp_regarder_derriere', 0, 1]], accueil: ['sp_poings_sur_les_hanches', 'sp_provoquer'] },
    'dialogue.vinicius': { base: 'garde', act: [['sp_frimer', 200, 3], ['jongler', 140, 3]],
      geste: [['tir_au_but', 0, 2], ['sp_provoquer', 0, 1], ['victoire', 0, 1], ['sp_poings_sur_les_hanches', 0, 1]], accueil: ['sp_frimer', 'victoire'] },
    'dialogue.kamel_pont': { base: 'camp', act: [['assis_genoux_poitrine', 240, 2], ['sp_assis_cool', 300, 2], ['sp_ecouter_cassette', 200, 2]],
      geste: [['sp_regarder_derriere', 0, 3], ['sp_chut', 0, 1], ['sp_tousser', 0, 2], ['regarder_alentour', 0, 1]], accueil: ['sp_chut'] },
    'dialogue.kamel_cellule': { base: 'abri', act: [['assis_genoux_poitrine', 260, 3], ['sp_assis_epuise', 260, 2], ['sp_assis_bras_croises', 260, 2]],
      geste: [['sp_se_prendre_la_tete', 0, 2], ['sp_tousser', 0, 2], ['sp_regarder_derriere', 0, 1], ['sp_desespoir', 0, 1]], accueil: ['sp_pencher_la_tete'] },
    'dialogue.brigadiere_kayssi': { base: 'guichet', act: [['sp_ecrire', 140, 3], ['sp_expliquer_table', 200, 2], ['sp_consulter_tablette', 200, 2], ['sp_lire_journal', 220, 1]],
      geste: [['sp_poings_sur_les_hanches', 0, 2], ['sp_montrer_l_heure', 0, 1], ['sp_reflechir', 0, 2], ['sp_regarder_derriere', 0, 1]], accueil: ['sp_poings_sur_les_hanches'] },
    'dialogue.docteure_saouda': { base: 'soin', act: [['sp_ecrire', 140, 2], ['sp_se_laver_mains', 200, 2], ['sp_consulter_tablette', 180, 2]], accueil: ['sp_faire_signe'] },
    'dialogue.brigadier_rayek': { base: 'garde', act: [['sp_consulter_tablette', 200, 3], ['sp_arme_securite', 200, 2], ['regarder_alentour', 160, 2], ['sp_ecrire', 140, 1]],
      geste: [['sp_montrer_l_heure', 0, 3], ['sp_guetter', 0, 2], ['bailler', 0, 1], ['sp_poings_sur_les_hanches', 0, 1]], accueil: ['sp_faire_signe'] },
    'enfant.mounia': { base: 'enfant', act: [['examiner_objet', 160, 3], ['sp_fouiller_dans_un_tas', 160, 2]], geste: [['sp_content', 0, 2], ['sp_timide', 0, 1]], accueil: ['sp_timide'] },
    'enfant.faiza': { base: 'enfant', act: [['regarder_alentour', 160, 2]], geste: [['sp_chut', 0, 3], ['sp_regarder_derriere', 0, 1]], accueil: ['sp_chut'] },
    'enfant.yanis': { base: 'enfant', act: [['sp_regarder_le_sol', 200, 3], ['examiner_objet', 160, 2]], geste: [['sp_montrer_en_bas', 0, 2], ['sp_admirer', 0, 1]], accueil: ['sp_faire_coucou'] },
    'enfant.ibou': { base: 'enfant', act: [['regarder_au_loin', 200, 3]], geste: [['sp_montrer_devant', 0, 2], ['sp_chut', 0, 1], ['sp_montrer_du_doigt', 0, 2]], accueil: ['sp_chut'] },
    'enfant.nayla': { base: 'enfant', act: [['assis_regarder', 240, 3]], geste: [['sp_triste', 0, 2], ['sp_se_toucher_le_visage', 0, 2]], accueil: ['sp_pencher_la_tete'] },
    'enfant.sami': { base: 'enfant', act: [['examiner_objet', 160, 3], ['deterrer', 120, 2]], geste: [['sp_admirer', 0, 2], ['sp_content', 0, 2], ['sp_montrer_du_doigt', 0, 1]], accueil: ['sp_faire_coucou'] },
    'dialogue.hajar': { base: 'enfant', act: [['sp_ecrire_dessiner', 220, 4], ['assis_genoux_poitrine', 200, 1]], geste: [['sp_timide', 0, 2], ['sp_pencher_la_tete', 0, 2]], accueil: ['sp_timide'] },
    'dialogue.le_foundi_flat': { base: 'camp', act: [['sp_expliquer_tableau', 240, 3], ['sp_lire_assis', 300, 1], ['sp_appuye_canne', 240, 1]],
      geste: [['sp_poings_sur_les_hanches', 0, 2], ['sp_reflechir', 0, 2], ['sp_regarder_derriere', 0, 1]], accueil: ['sp_poings_sur_les_hanches'] },
    'dialogue.kamel_galeries': { base: 'garde', act: [['sp_ecouter_cassette', 200, 3], ['hocher_rythme', 200, 2], ['sp_accoude_au_mur_ecoute', 220, 1]],
      geste: [['sp_regarder_derriere', 0, 2], ['sp_tousser', 0, 1], ['sp_poings_sur_les_hanches', 0, 1]], accueil: ['sp_poings_sur_les_hanches'] },
    'dialogue.bakoutoubo': { base: 'champs', act: [['creuser', 160, 2], ['sp_creuser_beche', 200, 2], ['sp_assis_cool', 300, 1]],
      geste: [['s_essuyer_le_front', 0, 2], ['sp_regarder_le_ciel', 0, 1], ['sp_s_etirer', 0, 1]], accueil: ['saluer'] },
    'dialogue.eniy': { base: 'etal', act: [['compter_billets', 160, 4], ['marchander', 160, 2], ['sp_accoude_devant', 240, 2]],
      geste: [['sp_donner_billets', 0, 2], ['sp_faire_signe', 0, 1], ['sp_regarder_derriere', 0, 1]], accueil: ['sp_faire_signe', 'marchander'] },
    'dialogue.ferrailleur': { base: 'atelier', act: [['sp_cle_molette', 200, 3], ['examiner_objet', 160, 3], ['compter_billets', 160, 1]],
      geste: [['s_essuyer_le_front', 0, 2], ['sp_poings_sur_les_hanches', 0, 1]], accueil: ['sp_faire_signe'] },
    'dialogue.maraichere': { base: 'champs', act: [['sp_creuser_beche', 200, 2], ['sp_couper_legumes', 200, 3], ['examiner_objet', 160, 2]],
      geste: [['s_essuyer_le_front', 0, 2], ['sp_regarder_le_ciel', 0, 1]], accueil: ['saluer'] },
    'dialogue.brocanteur': { base: 'etal', act: [['examiner_objet', 160, 4], ['sp_fouiller_dans_un_tas', 160, 2], ['sp_accoude_devant', 240, 1]],
      geste: [['sp_regarder_derriere', 0, 3], ['sp_chut', 0, 1]], accueil: ['sp_faire_signe'] },
    'dialogue.jeffrey': { base: 'peche', act: [['sp_fouiller_dans_un_tas', 160, 3], ['sp_cle_molette', 200, 2], ['aiguiser_assis', 240, 1]], accueil: ['sp_faire_signe'] }
  }
}

// profil complet d'un personnage : la base, ses gestes à lui en plus (poids doublés pour qu'ils dominent)
function pnjaProfil(tag) {
  var p = PNJA.perso[tag], cle = 'perso:' + tag
  if (!VIE_P[cle]) {
    var b = VIE_P[p.base] || VIE_P.attente
    var dbl = l => l.map(x => [x[0], x[1], x[2] * 2, x[3]])
    VIE_P[cle] = {
      pAct: b.pAct,
      act: dbl(p.act || []).concat((b.act || []).filter(x => !(p.act || []).some(y => y[0] == x[0]))),
      geste: dbl(p.geste || []).concat((b.geste || []).filter(x => !(p.geste || []).some(y => y[0] == x[0]) && x[3] != 'social')),
      accueil: p.accueil || b.accueil
    }
  }
  return cle
}

function pnjaMoment(level) {
  var t = Number(level.getDayTime() % 24000)
  return t < 3000 ? 'matin' : t < 11000 ? 'journee' : t < 14000 ? 'soir' : t < 23000 ? 'nuit' : 'matin'
}

function pnjaTour(server) {
  if (typeof atheriaVieTour != 'function' || typeof PNJQ == 'undefined') return
  var level = server.overworld(), now = atheriaVieMaintenant(server), joueurs = []
  server.players.forEach(p => { if (String(p.level.dimension) == 'minecraft:overworld' && !p.isSpectator()) joueurs.push(p) })
  if (!joueurs.length) return
  var moment = pnjaMoment(level)
  PNJQ.places.forEach(pl => {
    var tag = pl[0]
    if (!PNJA.perso[tag]) return
    var lieux = [[pl[1], pl[2], pl[3]]], alt = PNJQ.actes && PNJQ.actes[tag]
    if (alt) lieux.push([alt[1], alt[2], alt[3]])
    lieux.forEach((lieu, rang) => {
      var cle = tag + '#' + rang, proche = 1e9, dansRecit = false
      for (var i = 0; i < joueurs.length; i++) {
        var q = joueurs[i], dx = q.x - lieu[0], dy = q.y - lieu[1], dz = q.z - lieu[2], d = dx * dx + dy * dy + dz * dz
        if (d < proche) proche = d
        if (d < 144 && PNJA_RECIT) { try { if (PNJA_RECIT.protege(q)) dansRecit = true } catch (x) {} }
      }
      if (proche > PNJA.rayon * PNJA.rayon) { delete PNJA.ents[cle]; return }
      // l'entité : gardée d'un tour à l'autre, recherchée près de sa place sinon
      var ent = PNJA.ents[cle]
      if (!ent || !ent.isAlive() || ent.distanceToSqr(lieu[0], lieu[1], lieu[2]) > 2.25) {
        ent = null
        try {
          level.getEntities(null, new (pnjqJ().AABB)(lieu[0] - 2, lieu[1] - 2, lieu[2] - 2, lieu[0] + 2, lieu[1] + 3, lieu[2] + 2)).forEach(e => {
            if (!ent && e.isAlive() && e.tags.contains(tag)) ent = e
          })
        } catch (x) {}
        PNJA.ents[cle] = ent
      }
      if (!ent) return
      var etat = atheriaVieEtat(PNJA.etats, cle)
      // dialogue ou cinématique en cours : on laisse la main ; un joueur tout près : on coupe le geste long et on attend
      if (dansRecit) { etat.prochain = now + 6000; return }
      var bouge = false
      try { bouge = ent.getDeltaMovement().horizontalDistanceSqr() > 0.0009 } catch (x) {}
      if (proche < PNJA.pres * PNJA.pres || bouge) {
        atheriaVieBouge(ent, etat, now)
        etat.prochain = Math.max(etat.prochain, now + 8000)
        return
      }
      atheriaVieTour({ ent: ent, etat: etat, now: now, level: level, moment: moment, groupe: 'pnj:' + tag, voisins: null, profil: pnjaProfil(tag), skin: '' })
    })
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 23) return
  try { pnjaTour(server) } catch (err) { console.error('[Atheria PNJ ambiance] ' + err) }
})
