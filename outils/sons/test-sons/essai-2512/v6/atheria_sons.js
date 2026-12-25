// Atheria - ambiances de zone et musiques des soirées live (Mika 01/12 : « les sons doivent être bien dosés »).
// Le serveur dit dans quelle zone est le joueur (atheria_sons.js côté serveur) ; ici on joue l'ambiance.
//  - Ambiance : segments de 12 s (5 variantes, fondus de 2,5 s) relancés toutes les 9,5 s, qui se chevauchent :
//    jamais de boucle audible, entrée et sortie en fondu. Sons faits maison (outil de synthèse du projet), libres de droits.
//  - Accents rares (corbeaux, métal, gravats, infecté lointain) : 1 toutes les 35 à 90 s, jamais deux fois le même de suite.
//  - Musique de fond (Mika 18/12 : « ne pas ressentir de vide ») : elle suit la situation du joueur (jour, nuit, refuge,
//    ruines dangereuses, sous terre) et remplace la liste de Minecraft (music.game est vide dans kubejs/assets/minecraft).
//    2 à 5 min de silence entre deux pistes. Zone rouge et zone contaminée : aucune musique, le silence fait peur.
//    Monstre agressif tout près : pas de nouvelle piste.
//  - Musique des moments (soirées live, attaque de Longoni, horde, lune de sang, chapitre) : le serveur envoie
//    'atheria_musique' {m: <moment>} ; chaque moment = un événement atheria:musique.evt.<moment> de sounds.json, à
//    remplacer par la piste choisie par Mika. Elle passe devant la musique de fond.
// Les accents passent par des événements atheria:accent.* sans sous-titre : pas de faux « Un husk grogne » à l'écran.
// Réglages du joueur : curseur « Ambiance/Environnement » pour les ambiances et accents, « Musique » pour les soirées
// (Options > Musique et sons). En plus, kubejs/config/atheria_sons.json : ambiances, accents, musique_live (0 à 1).
var ATHERIA_SONS_FICHIER = 'kubejs/config/atheria_sons.json'
var ATHERIA_SONS_BASE = {
  // volume du lit par zone, avant le curseur Ambiance du joueur (mesuré face aux tirs TaCZ, environ 15 LU au-dessus)
  lits: { refuge: 0.8, ruines: 0.9, danger: 0.9, rouge: 1.0, gaz: 0.9 },
  // [son, volume, hauteur min, hauteur max, distance en blocs (0 = sans position), jour seulement]
  accents: {
    ruines: [['atheria:accent.corbeau', 0.22, 0.9, 1.05, 0, true], ['atheria:accent.metal', 0.35, 0.45, 0.6, 11],
             ['atheria:accent.gravats', 0.45, 0.6, 0.8, 9], ['atheria:accent.chaine', 0.5, 0.5, 0.7, 8],
             ['atheria:accent.rafale', 0.18, 0.95, 1.05, 0]],
    danger: [['atheria:accent.corbeau', 0.2, 0.85, 1.0, 0, true], ['atheria:accent.metal', 0.35, 0.45, 0.55, 12],
             ['atheria:accent.gravats', 0.45, 0.6, 0.75, 10], ['atheria:accent.infecte', 0.45, 0.75, 0.85, 14],
             ['atheria:accent.rafale', 0.2, 0.9, 1.0, 0]],
    rouge:  [['atheria:accent.metal', 0.35, 0.4, 0.5, 12], ['atheria:accent.infecte', 0.5, 0.7, 0.8, 14],
             ['atheria:accent.chaine', 0.5, 0.45, 0.6, 9], ['atheria:accent.rafale', 0.22, 0.85, 0.95, 0]],
    gaz:    [['atheria:accent.bulles', 0.3, 0.5, 0.65, 8], ['atheria:accent.sifflement', 0.12, 0.45, 0.55, 9]]
  },
  // musique de fond par situation (pistes du jeu, volumes ramenés à -18,5 LUFS dans sounds.json)
  fonds: {
    jour: ['atheria:musique.live.echo_in_the_wind', 'atheria:musique.live.left_to_bloom', 'atheria:musique.fond.one_more_day',
           'atheria:musique.fond.wending', 'atheria:musique.live.featherfall', 'atheria:musique.live.comforting_memories', 'atheria:musique.fond.a_familiar_room'],
    refuge: ['atheria:musique.live.comforting_memories', 'atheria:musique.fond.a_familiar_room', 'atheria:musique.fond.one_more_day', 'atheria:musique.live.left_to_bloom'],
    nuit: ['atheria:musique.live.eld_unknown', 'atheria:musique.live.deeper', 'atheria:musique.fond.ancestry', 'atheria:musique.fond.labyrinthine',
           'atheria:musique.fond.so_below', 'atheria:musique.live.echo_in_the_wind'],
    danger: ['atheria:musique.live.eld_unknown', 'atheria:musique.fond.labyrinthine', 'atheria:musique.fond.so_below', 'atheria:musique.live.deeper'],
    grotte: ['atheria:musique.fond.ancestry', 'atheria:musique.live.deeper', 'atheria:musique.fond.so_below', 'atheria:musique.fond.labyrinthine', 'atheria:musique.live.eld_unknown']
  },
  // moments : [boucle, pause min, pause max en ticks entre deux passages]. Une piste de Mika faite pour boucler : pause 20.
  moments: {
    siege_debut: [true, 400, 900], siege_vagues: [true, 400, 900], siege_repit: [true, 200, 400], siege_boss: [true, 200, 400], siege_victoire: [false], siege_defaite: [false],
    horde: [true, 600, 1200], lune_sang: [false], chapitre: [false], premiere_nuit: [true, 1200, 2400],
    rallye: [true, 200, 400], tournoi: [true, 200, 400], tournoi_duel: [true, 20, 40], tournoi_mort_subite: [true, 20, 40], tournoi_champion: [false], chm: [true, 400, 900], chm_hajar: [true, 200, 400], action: [true, 1200, 2400], calme_soiree: [true, 1200, 2400], fin_soiree: [false]
  },
  prioritaires: ['tournoi', 'tournoi_duel', 'tournoi_mort_subite', 'tournoi_champion', 'siege_boss', 'siege_victoire', 'siege_defaite', 'horde', 'lune_sang', 'chapitre', 'chm_hajar'],
  // anciens noms envoyés par les scripts de soirée
  alias: { tension: 'action', calme: 'calme_soiree', course: 'rallye', fin: 'fin_soiree' },
  fondSilenceMin: 2400, fondSilenceMax: 6000, fondPremier: 600,
  // vie de l'île selon l'heure (Mika 18/12) : [son, volume, hauteur min, max, distance, heure début, heure fin, nombre de cris]
  // chiens errants au lever et à la tombée du jour, roussettes au crépuscule, un chien qui hurle au loin la nuit.
  // Jamais en zone rouge ni contaminée, ni sous terre. Sous la pluie : seulement les gouttes, à l'abri.
  ile: [['atheria:ile.chien', 0.22, 0.85, 1.05, 34, 22800, 1500, 3], ['atheria:ile.chien', 0.2, 0.85, 1.05, 34, 11500, 13500, 3],
        ['atheria:ile.roussette', 0.14, 0.5, 0.65, 14, 11800, 14200, 4], ['atheria:ile.chien_hurle', 0.1, 0.9, 1.0, 48, 14500, 21500, 1]],
  ileMin: 500, ileMax: 1400,
  goutte: ['atheria:ile.goutte', 0.3, 0.9, 1.1, 3],
  segmentTicks: 190,           // 9,5 s : le segment suivant démarre pendant le fondu de sortie du précédent
  accentMin: 700, accentMax: 1800,
  silenceMin: 1200, silenceMax: 2400,
  dedansFacteur: 0.55          // sous un toit ou en intérieur : le vent du dehors arrive étouffé
}
var ATHERIA_SONS = {
  zone: '', prochainLit: 0, prochainAccent: 0, dernierAccent: -1, tick: 0, dedans: false,
  humeur: '', piste: null, prochainePiste: 0, dernierePiste: '', fin: false,
  fond: null, siege: null, prochainFond: 0, dernierFond: '', menace: false, prochainIle: 0, prochaineGoutte: 0,
  reglages: null
}

function atheriaSonsReglages() {
  if (ATHERIA_SONS.reglages) return ATHERIA_SONS.reglages
  var r = { ambiances: 1, accents: 1, musique_live: 1, musique_fond: 1 }
  try {
    var lu = JsonIO.read(ATHERIA_SONS_FICHIER)
    if (lu) ['ambiances', 'accents', 'musique_live', 'musique_fond'].forEach(k => { if (lu[k] != null) r[k] = Math.max(0, Math.min(1, Number(lu[k]))) })
    else JsonIO.write(ATHERIA_SONS_FICHIER, r)
  } catch (e) { console.warn('[Atheria sons] réglages : ' + e) }
  ATHERIA_SONS.reglages = r
  return r
}

function atheriaSonsJouer(id, source, volume, hauteur, x, y, z, relatif, position) {
  var mc = Client
  if (volume <= 0.001) return null
  var SSI = Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance')
  var SI = Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance')
  var Att = Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance$Attenuation')
  var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var SS = Java.loadClass('net.minecraft.sounds.SoundSource')
  var inst = new SSI(RL.parse(id), SS[source], volume, hauteur, SI.createUnseededRandom(), false, 0,
    position ? Att.LINEAR : Att.NONE, x, y, z, relatif)
  mc.getSoundManager().play(inst)
  return inst
}

function atheriaSonsAleatoire(a, b) { return a + Math.random() * (b - a) }

function atheriaSonsLit(t) {
  var z = ATHERIA_SONS.zone
  if (!z || t < ATHERIA_SONS.prochainLit) return
  var v = (ATHERIA_SONS_BASE.lits[z] || 0) * atheriaSonsReglages().ambiances * (ATHERIA_SONS.dedans ? ATHERIA_SONS_BASE.dedansFacteur : 1)
  atheriaSonsJouer('atheria:ambiance.' + z, 'AMBIENT', v, atheriaSonsAleatoire(0.97, 1.03), 0, 0, 0, true, false)
  ATHERIA_SONS.prochainLit = t + ATHERIA_SONS_BASE.segmentTicks
}

function atheriaSonsAccent(t, p) {
  var liste = ATHERIA_SONS_BASE.accents[ATHERIA_SONS.zone]
  if (!liste || t < ATHERIA_SONS.prochainAccent) return
  ATHERIA_SONS.prochainAccent = t + Math.floor(atheriaSonsAleatoire(ATHERIA_SONS_BASE.accentMin, ATHERIA_SONS_BASE.accentMax))
  var jour = Client.level.isDay()
  var choix = liste.map((a, i) => i).filter(i => i != ATHERIA_SONS.dernierAccent && (!liste[i][5] || jour))
  if (!choix.length) return
  var i = choix[Math.floor(Math.random() * choix.length)], a = liste[i]
  ATHERIA_SONS.dernierAccent = i
  var v = a[1] * atheriaSonsReglages().accents * (ATHERIA_SONS.dedans ? 0.7 : 1)
  var h = atheriaSonsAleatoire(a[2], a[3])
  if (!a[4]) { atheriaSonsJouer(a[0], 'AMBIENT', v, h, 0, 0, 0, true, false); return }
  // un point au hasard autour du joueur, un peu en hauteur : on l'entend venir d'une direction, à travers les murs
  var ang = Math.random() * Math.PI * 2, d = a[4] * atheriaSonsAleatoire(0.8, 1.2)
  atheriaSonsJouer(a[0], 'AMBIENT', v, h, p.x + Math.cos(ang) * d, p.y + atheriaSonsAleatoire(1, 4), p.z + Math.sin(ang) * d, false, true)
}

// Mika 19/12 : « certaines musiques se chevauchent ». Avant chaque piste : la musique du menu, qui continue en jeu
// jusqu'à sa fin, est attendue ; toute autre musique encore active (piste d'un autre mod, piste perdue après un
// rechargement des scripts) est coupée. Une seule musique à la fois.
function atheriaSonsMenuJoue() {
  try { return Client.getMusicManager().isPlayingMusic(Java.loadClass('net.minecraft.sounds.Musics').MENU) } catch (e) { return false }
}
// Mika 22/12 (passe finale) : la vidéo d'ouverture ou d'intro a sa propre bande son, et la musique des écrans de
// chargement (mod atheria_accueil) finit en fondu toute seule : pendant ce temps, aucune piste ici.
// Pendant une vidéo, Conditional Videos coupe lui-même tous les sons du jeu et refuse les nouveaux (VideoAudioState) :
// une piste lancée à ce moment-là ne démarrerait jamais, d'où l'attente ici. `court` : pour l'attaque ou le rallye,
// qui reprennent 1 s après le fondu de la musique de chargement au lieu de 7 s pour la musique de fond.
var ATHERIA_SONS_CLASSES = {}
function atheriaSonsClasse(nom) {
  if (!(nom in ATHERIA_SONS_CLASSES)) { try { ATHERIA_SONS_CLASSES[nom] = Java.loadClass(nom) } catch (x) { ATHERIA_SONS_CLASSES[nom] = null } }
  return ATHERIA_SONS_CLASSES[nom]
}
function atheriaSonsEcranMusical(court) {
  var e = Client.screen ? '' + Client.screen : ''
  if (/conditionalvideos|watermedia/i.test(e)) return 'video'
  try { var cv = atheriaSonsClasse('org.mateof24.conditionalvideos.video.VideoAudioState'); if (cv && cv.shouldMuteAudio()) return 'video' } catch (x) { }
  try { if (Client.options.getSoundSourceVolume(atheriaSonsClasse('net.minecraft.sounds.SoundSource').MUSIC) <= 0) return 'video' } catch (x) { }
  // protegee() repasse à faux dès le début du fondu de sortie (3 s) : on attend encore 10 s (test PC 23/12)
  var protegee = false
  try { var sc = atheriaSonsClasse('fr.atheria.accueil.client.SonChargement'); protegee = !!(sc && sc.protegee()) } catch (x) { }
  if (protegee) { ATHERIA_SONS.chargementVu = ATHERIA_SONS.tick; return 'chargement' }
  if (ATHERIA_SONS.chargementVu != null && ATHERIA_SONS.tick - ATHERIA_SONS.chargementVu < (court ? 80 : 200)) return 'chargement'
  return ''
}
function atheriaSonsPiste(id, reglage) {
  var sm = Client.getSoundManager()
  try { Client.getMusicManager().stopPlaying() } catch (e) { }
  sm.stop(null, Java.loadClass('net.minecraft.sounds.SoundSource').MUSIC)
  return atheriaSonsJouer(id, 'MUSIC', reglage, 1, 0, 0, 0, true, false)
}

function atheriaSonsHeure(h, a, b) { return a <= b ? (h >= a && h < b) : (h >= a || h < b) }

function atheriaSonsIle(t, p) {
  var s = ATHERIA_SONS, z = s.zone, lvl = Client.level, B = ATHERIA_SONS_BASE
  if (z == 'rouge' || z == 'gaz' || p.y < 50 || s.horsIle) return
  var vol = atheriaSonsReglages().accents
  if (lvl.isRaining()) {
    // à l'abri sous la pluie : quelques gouttes qui tombent du toit, tout près
    if (!s.dedans || t < s.prochaineGoutte) return
    s.prochaineGoutte = t + Math.floor(atheriaSonsAleatoire(30, 110))
    var g = B.goutte, an = Math.random() * Math.PI * 2
    atheriaSonsJouer(g[0], 'WEATHER', g[1] * vol, atheriaSonsAleatoire(g[2], g[3]), p.x + Math.cos(an) * g[4], p.y + 1.5, p.z + Math.sin(an) * g[4], false, true)
    return
  }
  if (t < s.prochainIle) return
  s.prochainIle = t + Math.floor(atheriaSonsAleatoire(B.ileMin, B.ileMax))
  var h = lvl.getDayTime() % 24000
  var choix = B.ile.filter(a => atheriaSonsHeure(h, a[5], a[6]))
  if (!choix.length) return
  var a = choix[Math.floor(Math.random() * choix.length)], n = 1 + Math.floor(Math.random() * a[7])
  var ang = Math.random() * Math.PI * 2, d = a[4] * atheriaSonsAleatoire(0.7, 1.2), v = a[1] * vol * (s.dedans ? 0.6 : 1)
  var x = p.x + Math.cos(ang) * d, y = p.y + atheriaSonsAleatoire(2, 8), zz = p.z + Math.sin(ang) * d
  // plusieurs cris du même endroit, espacés comme un vrai animal
  for (var i = 0; i < n; i++) {
    (function (k) {
      ATHERIA_SONS_ILE_FILE.push([t + k * Math.floor(atheriaSonsAleatoire(12, 30)), a[0], v * atheriaSonsAleatoire(0.85, 1.1), atheriaSonsAleatoire(a[2], a[3]), x, y, zz])
    })(i)
  }
}
var ATHERIA_SONS_ILE_FILE = []
function atheriaSonsIleFile(t) {
  for (var i = ATHERIA_SONS_ILE_FILE.length - 1; i >= 0; i--) {
    var c = ATHERIA_SONS_ILE_FILE[i]
    if (c[0] > t) continue
    ATHERIA_SONS_ILE_FILE.splice(i, 1)
    atheriaSonsJouer(c[1], 'AMBIENT', c[2], c[3], c[4], c[5], c[6], false, true)
  }
}

function atheriaSonsNotreMusique() {
  var s = ATHERIA_SONS, sm = Client.getSoundManager()
  return !!((s.fond && sm.isActive(s.fond)) || (s.piste && sm.isActive(s.piste)) || (s.siege && s.siege.inst && sm.isActive(s.siege.inst)))
}
function atheriaSonsMusique(t) {
  var s = ATHERIA_SONS, mc = Client, sm = mc.getSoundManager()
  // la musique de situation du jeu (boss, etc.) se tait : c'est ce script qui la remplace
  try {
    var mm = mc.getMusicManager(), sit = mc.getSituationalMusic()
    if (sit && mm.isPlayingMusic(sit)) sm.stop(sit.getEvent().value().getLocation(), atheriaSonsClasse('net.minecraft.sounds.SoundSource').MUSIC)
  } catch (e) { }
  var ecran = atheriaSonsEcranMusical(!!s.siege)
  if (ecran == 'video') {
    if (s.fond && sm.isActive(s.fond)) { sm.stop(s.fond); s.fond = null; s.prochainFond = t + 600 }
    if (s.piste && sm.isActive(s.piste)) { sm.stop(s.piste); s.piste = null; s.prochainePiste = t + 200 }
    if (s.siege && s.siege.inst) { var q = s.siege; sm.stop(q.inst); q.inst = null; if (q.coupe) q.nom = q.coupe.vers; q.coupe = null; q.pause = true }
    s.videoVue = t
    return
  }
  // fin d'une vidéo (ouverture du jour 1, intro) : la musique de fond revient 15 s après, quand le réveil est passé (le
  // chien gratte à la porte). Le lecteur avait coupé tous les sons : elle revenait sur la dernière image de la vidéo, ou
  // seulement 2 à 5 minutes après, au hasard de ce qui jouait avant.
  if (s.videoVue != null) { s.videoVue = null; if (s.fond && !sm.isActive(s.fond)) s.fond = null; s.prochainFond = t + 300 }
  if (ecran == 'chargement') return
  // une de nos pistes joue : toute autre musique (lune d'Enhanced Celestials, boss d'un mod...) est arrêtée
  if (t % 20 == 0 && atheriaSonsNotreMusique()) { try { mc.getMusicManager().stopPlaying() } catch (e) { } }
  if (s.siege) { atheriaSiegeTick(t); return }
  if (!s.humeur) { atheriaSonsFond(t); return }
  // un moment commence pendant la musique de fond : elle laisse la place
  if (s.fond && sm.isActive(s.fond)) { sm.stop(s.fond); s.fond = null; s.prochainePiste = Math.max(s.prochainePiste, t + 20) }
  if (s.piste && sm.isActive(s.piste)) return
  var m = ATHERIA_SONS_BASE.moments[s.humeur] || [false]
  if (s.piste) {
    // piste finie : pause avant la suivante ; un moment qui ne boucle pas, ou la fin demandée : retour à la musique de fond
    s.piste = null
    // coupée par un changement de monde : Minecraft affiche l'écran de chargement du monde, coupe les sons et joue un
    // dernier tick dans l'ancien monde (voir ClientEvents.tick). Une piste finie d'elle-même ne repart pas.
    s.coupee = /ReceivingLevelScreen/.test('' + mc.screen) ? [t, s.humeur, s.fin] : null
    // coupée par un changement de monde (Minecraft coupe alors tous les sons ; tournoi : entrée dans l'arène, retour
    // chez soi à la fin) : elle repart 2 s après ; si la fin était demandée, c'est la musique de fin de soirée
    if (s.mondeChange != null && t - s.mondeChange < 100) {
      if (s.fin) { s.humeur = 'fin_soiree'; s.fin = false }
      s.prochainePiste = t + 40
      return
    }
    if (s.fin || !m[0]) { s.humeur = ''; s.fin = false; s.prochainFond = t + Math.floor(atheriaSonsAleatoire(1200, 2400)); return }
    s.prochainePiste = t + Math.floor(atheriaSonsAleatoire(m[1], m[2]))
    return
  }
  if (t < s.prochainePiste) return
  s.piste = atheriaSonsPiste('atheria:musique.evt.' + s.humeur, atheriaSonsReglages().musique_live)
  if (!s.piste) s.humeur = ''
}

// Mika 23/12 : l'attaque de Longoni joue « Pusher » (Justice feat. Gesaffelstein), qu'il a choisi, en morceaux qui
// s'enchaînent à la mesure (113,37 BPM). Fichiers de son dossier privé, jamais dans GitHub (générateur siege_pusher.py
// dans sources/atheria-sons-1.1). Lancement : le début du morceau, l'intro calme passe sur la cinématique d'entrée.
// Fin de vague : l'action s'arrête net comme dans le morceau (3:00,5), le calme de 3:02-4:11 puis la montée de 4:11,
// dont la chute (4:50) tombe sur la corne de la vague suivante. Vague : l'action en boucle (raccords cousus dans les
// fichiers). Victoire : la fin du morceau ; défaite ou arrêt : l'arrêt net et le calme, en fondu. Sans les fichiers
// (téléchargement raté), les anciens moments siege_* de sounds.json jouent comme avant.
var ATHERIA_SIEGE = {
  id: 'siege', titre: 'attaque de Longoni', essai: 'siege_repit', fins: ['victoire', 'defaite'], suite: 'action',
  T: 529.2312,      // un temps, en ms
  arret: 341, chute: 548,
  corne: 114000,    // ms entre le début du répit et la corne (atheria_live_siege.js : pauseSec 120, corne à 6 s de la fin)
  // [début dans le fichier (s), premier temps du morceau d'origine, nombre de temps]
  cartes: {
    debut: [[0.048, 0, 324], [171.532, 548, 220], [287.96, 176, 148], [366.294, 548, 220], [482.721, 176, 148]],
    repit: [[0.0, 341, 427], [225.99, 176, 148], [304.324, 548, 220], [420.751, 176, 148]],
    action: [[0.0, 548, 220], [116.428, 176, 148], [194.762, 548, 220], [311.19, 176, 148]],
    victoire: [[0.0, 772, null]],
    defaite: [[0.0, 341, 63]]
  },
  dispo: null
}
// Mika 23/12 : le rallye de la RN1 joue « Blood Drain -Again- » (thème d'Eltnum), qu'il a choisi, pour chaque joueur.
// Fichiers de son dossier privé (générateur rallye_blood_drain.py). Moments envoyés joueur par joueur par le rallye :
// rallye (paddock) : silence ; rallye_intro (10 s avant le départ) : l'intro, dont la chute de 0:10 tombe sur le vert ;
// rallye_action (au vert) : rien si l'intro y est déjà, sinon l'action part tout de suite depuis 0:10 ; puis la boucle
// (le morceau revient à son début vers 3:07 : raccord cousu dans le fichier) ; rallye_arrivee (ligne franchie, abandon),
// fin ou stop : le dernier coup du morceau sur le premier temps qui vient.
var ATHERIA_RALLYE = {
  id: 'rallye', titre: 'rallye', essai: 'rallye_course', fins: ['fin'], suite: 'boucle',
  T: 631.6454, arret: null, chute: 16,
  cartes: {
    course: [[0.112, 0, 300], [189.587, 20, 280], [366.433, 20, 280], [543.279, 20, 280]],
    boucle: [[0.0, 16, 284], [179.373, 20, 280], [356.219, 20, 280]],
    fin: [[0.0, 316, null]]
  },
  dispo: null
}
function atheriaSiegeDispo(A) {
  if (A.dispo == null) {
    try { A.dispo = !!Client.getResourceManager().getResource(Java.loadClass('net.minecraft.resources.ResourceLocation').parse('atheria:sounds/musique/' + A.id + '/' + A.essai + '.ogg')).isPresent() } catch (e) { A.dispo = false }
    console.info('[Atheria sons] ' + A.titre + ' : ' + (A.dispo ? 'morceaux de Mika' : 'fichiers absents, anciennes pistes'))
  }
  return A.dispo
}
function atheriaSiegeJouer(nom) {
  var s = ATHERIA_SONS, q = s.siege
  if (q.inst) Client.getSoundManager().stop(q.inst)
  q.essais = (q.nom == nom && q.inst && Date.now() - q.t0 < 2500) ? (q.essais || 0) + 1 : 0   // même partie relancée aussitôt : voir atheriaSiegeTick
  q.nom = nom; q.coupe = null; q.t0 = Date.now(); s.piste = null
  // vidéo d'ouverture (l'attaque part pendant que les retardataires la regardent) : le jeu est muet, la piste ne
  // démarrerait pas ; musique de chargement (joueur qui se connecte en pleine attaque) : elle serait coupée net.
  // Le morceau attend et repart après (atheriaSiegeTick).
  if (atheriaSonsEcranMusical(true)) { q.inst = null; q.pause = true; return }
  q.inst = atheriaSonsPiste('atheria:musique.' + q.cfg.id + '.' + nom, atheriaSonsReglages().musique_live)
  console.info('[Atheria sons] ' + q.cfg.titre + ' : ' + nom)
  if (!q.inst) { s.siege = null; return }   // musique des soirées à 0 : rien
  q.muet = !Client.getSoundManager().isActive(q.inst)   // refusée par le moteur (son à 0, fenêtre réduite) : le fichier n'y est pour rien
}
// instants (ms) du fichier en cours où tombe le temps de rang `rang` dans la mesure (0 = le premier, 1 = le deuxième),
// hors calme et montée du répit ; le plus proche de `cible` (ou le premier) parmi ceux d'après `apres`
function atheriaSiegeCoupe(rang, apres, cible) {
  var q = ATHERIA_SONS.siege, A = q.cfg, best = null
  ;(A.cartes[q.nom] || []).forEach(m => {
    for (var i = 0; i < (m[2] || 0); i++) {
      var k = m[1] + i
      if ((rang >= 0 && k % 4 != rang) || (A.arret != null && k >= A.arret && k < A.chute)) continue
      var t = q.t0 + m[0] * 1000 + i * A.T
      if (t < apres) continue
      if (best == null || (cible == null ? t < best : Math.abs(t - cible) < Math.abs(best - cible))) best = t
    }
  })
  return best
}
function atheriaSiegeRecu(m, corne) {
  var s = ATHERIA_SONS, sm = Client.getSoundManager(), now = Date.now(), A = ATHERIA_SIEGE
  if (s.fond && sm.isActive(s.fond)) { sm.stop(s.fond); s.fond = null }
  var q = s.siege
  if (q && q.cfg != A) { if (q.inst) sm.stop(q.inst); q = s.siege = null }
  if (q && m == s.humeur) return   // même moment renvoyé (joueur qui revient, deuxième message) : rien ne change
  s.humeur = m == 'stop' ? '' : m
  var joue = q && q.inst && sm.isActive(q.inst)
  var dansCalme = joue && q.nom == 'repit' && now < q.t0 + (A.chute - A.arret) * A.T
  var action = joue && !dansCalme && (q.nom == 'debut' || q.nom == 'action' || q.nom == 'repit')
  if (!q) q = s.siege = { cfg: A, nom: '', inst: null, t0: 0, coupe: null }
  if (m == 'siege_debut') { if (!joue) atheriaSiegeJouer('debut'); return }
  if (m == 'siege_vagues' || m == 'siege_boss') {
    if (dansCalme && q.t0 + (A.chute - A.arret) * A.T - now > 40000) q.coupe = { t: now, vers: 'action' }   // arrivé en plein répit : la vague part sans attendre la chute
    else if (!joue || q.nom == 'victoire' || q.nom == 'defaite') q.coupe = { t: now, vers: 'action' }
    else if (q.coupe && q.coupe.vers == 'repit') q.coupe = null
    return
  }
  if (m == 'siege_repit') {
    if (dansCalme) return
    var depart = now + (corne != null ? corne : A.corne) - (A.chute - A.arret) * A.T   // r envoyé par le serveur : secondes jusqu'à la corne
    // coupe sur une mesure (≡1), sinon une demi-mesure (≡3), sinon n'importe quel temps : la chute doit tomber à 0,3 s de la corne au plus
    if (action) { var c = null; [1, 3, -1].some(r => { var t = atheriaSiegeCoupe(r, now + 300, depart); if (t != null && (c == null || Math.abs(t - depart) < Math.abs(c - depart))) c = t; return c != null && Math.abs(c - depart) <= 300 }); depart = c || now }
    q.coupe = { t: Math.max(now, depart), vers: 'repit' }
    return
  }
  if (m == 'siege_victoire') { q.coupe = { t: (action && atheriaSiegeCoupe(0, now + 100, null)) || now, vers: 'victoire' }; return }
  // défaite, ou soirée arrêtée : l'arrêt net et le calme en fondu ; en plein calme, on s'arrête là
  if (action) q.coupe = { t: atheriaSiegeCoupe(1, now + 100, null) || now, vers: 'defaite' }
  else { if (joue && q.nom != 'victoire' && q.nom != 'defaite') sm.stop(q.inst); if (!joue || (q.nom != 'victoire' && q.nom != 'defaite')) { s.siege = null; s.humeur = '' } }
}
function atheriaRallyeRecu(m, r) {
  var s = ATHERIA_SONS, sm = Client.getSoundManager(), now = Date.now(), A = ATHERIA_RALLYE
  if (s.fond && sm.isActive(s.fond)) { sm.stop(s.fond); s.fond = null }
  if (s.piste && sm.isActive(s.piste)) { sm.stop(s.piste); s.piste = null }
  var q = s.siege
  if (q && q.cfg != A) { if (q.inst) sm.stop(q.inst); q = null }
  var joue = q && q.inst && sm.isActive(q.inst)
  if (!q) q = s.siege = { cfg: A, nom: '', inst: null, t0: 0, coupe: null }
  s.humeur = m
  if (m == 'rallye') return   // paddock : silence, l'intro part avec le film de la grille
  if (m == 'rallye_intro') { if (!joue || q.nom == 'fin') atheriaSiegeJouer('course'); return }
  // podium (r = ms jusqu'aux vainqueurs) : l'intro repart pour que la chute de 0:10 tombe sur les vainqueurs ;
  // un seul équipage arrivé (r = 5,8 s) : l'intro de 10,2 s ne tient pas, l'action part seule sur les vainqueurs ;
  // rallye_podium_fin (fin du film) : le dernier coup, comme une arrivée
  if (m == 'rallye_podium') {
    if (r == null) r = 14600
    var attente = r - (A.cartes.course[0][0] * 1000 + A.chute * A.T)
    if (joue && q.nom != 'fin') sm.stop(q.inst)
    q.inst = null; q.nom = ''; q.coupe = attente > -300 ? { t: now + Math.max(0, attente), vers: 'course' } : { t: now + r, vers: 'boucle' }
    return
  }
  if (m == 'rallye_action') {
    // l'intro tombe d'elle-même sur 0:10 ; si elle n'y est pas (serveur qui rame, joueur qui revient), l'action part là
    var chute = q.nom == 'course' ? q.t0 + A.cartes.course[0][0] * 1000 + A.chute * A.T : 0
    if (!joue || q.nom == 'fin' || (q.nom == 'course' && now < chute - 400)) q.coupe = { t: now, vers: 'boucle' }
    return
  }
  // ligne franchie, abandon, fin de soirée : le dernier coup du morceau sur le premier temps qui vient
  if (joue && q.nom != 'fin') q.coupe = { t: atheriaSiegeCoupe(0, now + 100, null) || now, vers: 'fin' }
  else if (!joue) { s.siege = null; s.humeur = '' }
}
function atheriaSiegeTick(t) {
  var s = ATHERIA_SONS, q = s.siege, sm = Client.getSoundManager(), now = Date.now()
  if (s.fond && sm.isActive(s.fond)) { sm.stop(s.fond); s.fond = null }
  if (q.pause) {
    // après la vidéo ou le chargement : la partie en cours repart (le moment suivant du serveur recale la suite) ; une fin, non
    q.pause = false
    if (q.coupe) { q.nom = q.coupe.vers; q.coupe = null }
    if (q.cfg.fins.indexOf(q.nom) >= 0) { s.siege = null; s.humeur = ''; return }
    atheriaSiegeJouer(q.nom == 'course' ? 'boucle' : q.nom); return
  }
  if (q.coupe && now >= q.coupe.t - 25) { atheriaSiegeJouer(q.coupe.vers); return }   // à ±25 ms près (un tick dure 50 ms)
  if (q.coupe || (q.inst && sm.isActive(q.inst)) || !q.nom) return   // sans nom : attente (paddock du rallye)
  // arrêtée dans ses 2 premières secondes : coupée du dehors (changement de monde, rechargement des ressources) ou
  // fichier illisible. Un nouvel essai ; s'il s'arrête encore, le fichier est en cause : anciennes pistes.
  if (q.inst && now - q.t0 < 2000) {
    if (!q.essais) { atheriaSiegeJouer(q.nom); return }
    if (q.muet) { s.siege = null; return }   // anciennes pistes pour ce moment seulement : le moment suivant du serveur réessaie
    console.warn('[Atheria sons] ' + q.cfg.titre + ' : ' + q.nom + ' ne joue pas, anciennes pistes'); q.cfg.dispo = false; s.siege = null; return
  }
  if (q.cfg.fins.indexOf(q.nom) >= 0 || !q.inst) { s.siege = null; s.humeur = ''; s.prochainFond = t + Math.floor(atheriaSonsAleatoire(1200, 2400)); return }
  atheriaSiegeJouer(q.cfg.suite)   // vague ou course très longue : la boucle repart
}

// situation du joueur pour la musique de fond ; '' = silence
function atheriaSonsSituation() {
  var z = ATHERIA_SONS.zone, mc = Client, p = mc.player
  if (z == 'rouge' || z == 'gaz' || ATHERIA_SONS.menace) return ''
  if (p.y < 50 && ATHERIA_SONS.dedans) return 'grotte'
  if (z == 'refuge') return 'refuge'
  var h = mc.level.getDayTime() % 24000
  if (z == 'danger') return 'danger'
  return (h > 13000 && h < 23000) ? 'nuit' : 'jour'
}

function atheriaSonsFond(t) {
  var s = ATHERIA_SONS, sm = Client.getSoundManager()
  if (s.fond && sm.isActive(s.fond)) return
  if (s.fond) { s.fond = null; s.prochainFond = t + Math.floor(atheriaSonsAleatoire(ATHERIA_SONS_BASE.fondSilenceMin, ATHERIA_SONS_BASE.fondSilenceMax)); return }
  if (t < s.prochainFond) return
  if (atheriaSonsMenuJoue()) { s.prochainFond = t + 100; return }   // la musique du menu finit d'abord
  var sit = atheriaSonsSituation(), liste = ATHERIA_SONS_BASE.fonds[sit]
  if (!liste) { s.prochainFond = t + 200; return }   // silence : on regarde à nouveau dans 10 s
  var choix = liste.filter(x => x != s.dernierFond)
  var id = choix[Math.floor(Math.random() * choix.length)]
  s.dernierFond = id
  console.info('[Atheria sons] musique de fond (' + sit + ') : ' + id)
  s.fond = atheriaSonsPiste(id, atheriaSonsReglages().musique_fond)
  if (!s.fond) s.prochainFond = t + 1200
}

// un monstre agressif à moins de 16 blocs : pas de nouvelle piste de fond (vérifié chaque seconde)
function atheriaSonsMenace(p) {
  var Monster = Java.loadClass('net.minecraft.world.entity.monster.Monster')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var bb = new AABB(p.x - 16, p.y - 8, p.z - 16, p.x + 16, p.y + 8, p.z + 16)
  return Client.level.getEntitiesOfClass(Monster, bb).size() > 0
}

ClientEvents.tick(event => {
  var mc = Client, s = ATHERIA_SONS
  if (!mc.player || !mc.level) {
    if (s.fond || s.piste || s.siege) { try { if (s.fond) mc.getSoundManager().stop(s.fond); if (s.piste) mc.getSoundManager().stop(s.piste); if (s.siege && s.siege.inst) mc.getSoundManager().stop(s.siege.inst) } catch (e) { } }
    s.siege = null; ATHERIA_SIEGE.dispo = null; ATHERIA_RALLYE.dispo = null; s.monde = null; s.mondeChange = null; s.videoVue = null; s.horsIle = false
    s.zone = ''; s.humeur = ''; s.piste = null; s.fin = false; s.fond = null; s.prochainFond = s.tick + ATHERIA_SONS_BASE.fondPremier; s.prochainIle = s.tick + 600
    return
  }
  var t = ++s.tick
  // changement de monde = changement de dimension (essai PC du 25/12 : le numéro d'objet du monde, essayé avant, ne
  // voyait rien sur le vrai client ; la dimension, lue comme la sonde de l'essai la lit, y est juste)
  var monde = ''
  try { monde = '' + mc.level.dimension; if (!/^[a-z0-9_.-]+:[a-z0-9_.\/-]+$/.test(monde)) monde = '' + mc.level.dimension().location() } catch (e) { monde = '' }
  if (!monde) s.horsIle = false   // dimension illisible : on garde les sons de l'île
  else if (s.monde !== monde) {
    if (s.monde != null) {
      s.mondeChange = t
      // Minecraft coupe tous les sons un tick AVANT de donner le nouveau monde : la piste vient d'être vue « finie »
      // (essai PC : 10 à 20 s de silence au lieu de 2, musique de fin de soirée perdue). Elle repart 2 s après.
      var c = s.coupee
      if (c && t - c[0] < 100 && c[1] && !s.piste && !s.siege && (s.humeur == '' || s.humeur == c[1])) { s.humeur = c[2] ? 'fin_soiree' : c[1]; s.fin = false; s.prochainePiste = t + 40; console.info('[Atheria sons] changement de monde : ' + s.humeur + ' repart dans 2 s') }
    }
    s.monde = monde
    // la vie de l'île (chiens, roussettes, gouttes du toit) ne s'entend que sur l'île, pas dans l'arène du tournoi
    s.horsIle = monde != 'minecraft:overworld'
  }
  if (t % 20 == 0) {
    var p = mc.player
    s.dedans = !mc.level.canSeeSky(p.blockPosition().above())
    try { s.menace = atheriaSonsMenace(p) } catch (e) { s.menace = false; if (!s.menaceErreur) { s.menaceErreur = true; console.warn('[Atheria sons] monstres proches : ' + e) } }
  }
  try {
    atheriaSonsLit(t)
    atheriaSonsAccent(t, mc.player)
    atheriaSonsIle(t, mc.player)
    atheriaSonsIleFile(t)
    atheriaSonsMusique(t)
  } catch (e) {
    console.error('[Atheria sons] ' + e)
    s.zone = ''; s.humeur = ''
  }
})

// zone : '' (rien), refuge, ruines, danger, rouge, gaz
NetworkEvents.dataReceived('atheria_ambiance', event => { try { atheriaSonsAmbiance(event) } catch (e) { console.error('[Atheria sons] ' + e) } })
function atheriaSonsAmbiance(event) {
  var s = ATHERIA_SONS, z = String(event.data.getString('z') || '')
  if (z == s.zone) return
  console.info('[Atheria sons] ambiance : ' + (s.zone || 'aucune') + ' -> ' + (z || 'aucune'))
  // entrée en zone rouge : un coup sourd, au plus une fois par minute
  if (z == 'rouge' && s.tick > (s.signalRouge || 0)) { s.signalRouge = s.tick + 1200; atheriaSonsSignal('rouge') }
  s.zone = z
  s.prochainLit = 0
  s.dernierAccent = -1
  s.prochainAccent = s.tick + Math.floor(atheriaSonsAleatoire(300, 900))
}

// signaux courts : decouverte (premier passage dans un lieu nommé, envoyé par atheria_decouvertes.js), rouge ;
// tournoi_* : sons du spectacle, dans la catégorie Ambiance comme les sons des films du mod Récit (même niveau
// qu'eux, et une piste qui démarre juste après ne les coupe pas : elle n'arrête que la catégorie Musique)
function atheriaSonsSignal(nom) {
  console.info('[Atheria sons] signal : ' + nom)
  if (nom.indexOf('tournoi_') == 0 || nom.indexOf('podium_') == 0) { atheriaSonsJouer('atheria:signal.' + nom, 'AMBIENT', 1, 1, 0, 0, 0, true, false); return }
  atheriaSonsJouer('atheria:signal.' + nom, 'MUSIC', nom == 'rouge' ? atheriaSonsReglages().accents : atheriaSonsReglages().musique_fond, 1, 0, 0, 0, true, false)
}
NetworkEvents.dataReceived('atheria_signal', event => { try { atheriaSonsSignal(String(event.data.getString('s') || 'decouverte')) } catch (e) { console.error('[Atheria sons] ' + e) } })

// musique du moment : m = un moment de ATHERIA_SONS_BASE.moments (ou un ancien nom), stop (plus rien après la piste en cours)
NetworkEvents.dataReceived('atheria_musique', event => { try { atheriaSonsRecuMusique(event) } catch (e) { console.error('[Atheria sons] ' + e) } })
function atheriaSonsRecuMusique(event) {
  var s = ATHERIA_SONS, m = String(event.data.getString('m') || '')
  m = ATHERIA_SONS_BASE.alias[m] || m
  var enCours = s.siege ? s.siege.cfg : null
  if ((/^siege_/.test(m) || ((m == 'stop' || m == 'fin_soiree') && enCours == ATHERIA_SIEGE)) && atheriaSiegeDispo(ATHERIA_SIEGE)) { console.info('[Atheria sons] musique du moment : ' + m); atheriaSiegeRecu(m, event.data.contains('r') ? event.data.getDouble('r') * 1000 : null); return }
  if ((/^rallye/.test(m) || ((m == 'stop' || m == 'fin_soiree') && enCours == ATHERIA_RALLYE)) && atheriaSiegeDispo(ATHERIA_RALLYE)) { console.info('[Atheria sons] musique du moment : ' + m); atheriaRallyeRecu(m, event.data.contains('r') ? event.data.getDouble('r') * 1000 : null); return }
  // tournoi d'Angellow : une manche gagnée en finale = un coup de cloche, la musique du combat continue dessous ;
  // le podium : un cor au départ du film (son « CHAMPION D'ANGELLOW » sonne déjà à 8,6 s), puis la musique du champion
  if (m == 'tournoi_ko') { atheriaSonsSignal('tournoi_ko'); return }
  if (m == 'tournoi_champion' && s.humeur != m) atheriaSonsSignal('tournoi_cor')
  if (m == 'stop') {
    // on laisse finir la piste en cours plutôt que de la couper net
    if (s.piste) s.fin = true
    else s.humeur = ''
    return
  }
  if (s.humeur == m) s.fin = false   // le même moment renvoyé après un stop : la fin demandée est annulée
  if (!ATHERIA_SONS_BASE.moments[m] || s.humeur == m) return
  console.info('[Atheria sons] musique du moment : ' + m)
  var boucle = ATHERIA_SONS_BASE.moments[m][0]
  // une fin (victoire, fin de soirée) attend la fin de la piste en cours au lieu de la couper ; un autre moment la remplace
  if (!boucle && s.piste && Client.getSoundManager().isActive(s.piste) && (m == 'fin_soiree')) { s.fin = true; return }
  // un moment fort (boss, horde, lune, fin d'attaque) coupe la piste en cours ; sinon elle finit et la suivante suit le moment
  var actif = s.piste && Client.getSoundManager().isActive(s.piste), fort = ATHERIA_SONS_BASE.prioritaires.indexOf(m) >= 0
  if (actif && fort) { Client.getSoundManager().stop(s.piste); s.piste = null; actif = false }
  s.humeur = m; s.fin = false
  if (!actif) { s.piste = null; s.prochainePiste = s.tick + (fort ? 2 : 40) }   // moment fort (« COMBAT ! ») : la piste part sur le coup
}

// Mika 6/12 : « les zombies ne spawnent pas dans les zones sûres mais on entend quand même leurs sons ». Les cris
// viennent d'infectés restés dehors, au-delà de l'enceinte. En zone sûre (refuge), les cris d'ambiance des monstres
// qui ne sont pas tout près sont coupés ; un monstre à moins de 8 blocs (à la porte) s'entend toujours.
NativeEvents.onEvent('net.neoforged.neoforge.client.event.sound.PlaySoundEvent', event => {
  try {
    var s = event.getSound()
    // test PC 23/12 : la musique de Spore (they_awaken) partait par-dessus Pusher. Une de nos pistes joue :
    // toute autre musique est refusée avant même de démarrer (une seule musique à la fois).
    if (s != null && String(s.getSource()).toLowerCase() == 'music' && String(s.getLocation()).indexOf('atheria:') != 0 && atheriaSonsNotreMusique()) { event.setSound(null); return }
    if (ATHERIA_SONS.zone != 'refuge') return
    if (s == null || String(s.getSource()).toLowerCase() != 'hostile') return
    var id = String(s.getLocation())
    if (id.indexOf('ambient') < 0 && id.indexOf('growl') < 0 && id.indexOf('idle') < 0) return
    var p = Client.player
    if (!p) return
    var dx = s.getX() - p.getX(), dy = s.getY() - p.getY(), dz = s.getZ() - p.getZ()
    if (dx * dx + dy * dy + dz * dz > 64) event.setSound(null)
  } catch (e) { }
})

// Connexion à un serveur : l'état repart de zéro. Sans cela un moment resté en mémoire (duel du tournoi, attaque) repartait
// à la reconnexion, même la soirée finie. Le serveur renvoie de lui-même la zone et la musique en cours.
ClientEvents.loggedIn(event => {
  var s = ATHERIA_SONS
  s.siege = null; ATHERIA_SIEGE.dispo = null; ATHERIA_RALLYE.dispo = null; s.monde = null; s.mondeChange = null; s.coupee = null; s.videoVue = null; s.horsIle = false
  s.zone = ''; s.humeur = ''; s.piste = null; s.fin = false; s.fond = null; s.prochainFond = s.tick + ATHERIA_SONS_BASE.fondPremier; s.prochainIle = s.tick + 600
})
