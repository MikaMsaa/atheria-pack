// Atheria - ambiances de zone et musiques des soirées live (Mika 01/12 : « les sons doivent être bien dosés »).
// Le serveur dit dans quelle zone est le joueur (atheria_sons.js côté serveur) ; ici on joue l'ambiance.
//  - Ambiance : segments de 12 s (5 variantes, fondus de 2,5 s) relancés toutes les 9,5 s, qui se chevauchent :
//    jamais de boucle audible, entrée et sortie en fondu. Sons faits maison (outil de synthèse du projet), libres de droits.
//  - Accents rares (corbeaux, métal, gravats, infecté lointain) : 1 toutes les 35 à 90 s, jamais deux fois le même de suite.
//  - Musique des soirées live : pistes du jeu ramenées au niveau de la musique normale, 1 à 2 min de silence entre deux.
//    La musique normale du jeu se tait pendant ce temps.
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
  musiques: {
    // pistes du jeu (les joueurs les ont déjà), choisies hors de la rotation normale quand c'est possible
    tension: ['atheria:musique.live.precipice', 'atheria:musique.live.rubedo', 'atheria:musique.live.chrysopoeia', 'atheria:musique.live.deeper', 'atheria:musique.live.eld_unknown'],
    calme: ['atheria:musique.live.comforting_memories', 'atheria:musique.live.featherfall', 'atheria:musique.live.echo_in_the_wind'],
    course: ['atheria:musique.live.creator', 'atheria:musique.live.otherside', 'atheria:musique.live.precipice'],
    fin: ['atheria:musique.live.relic']
  },
  segmentTicks: 190,           // 9,5 s : le segment suivant démarre pendant le fondu de sortie du précédent
  accentMin: 700, accentMax: 1800,
  silenceMin: 1200, silenceMax: 2400,
  dedansFacteur: 0.55          // sous un toit ou en intérieur : le vent du dehors arrive étouffé
}
var ATHERIA_SONS = {
  zone: '', prochainLit: 0, prochainAccent: 0, dernierAccent: -1, tick: 0, dedans: false,
  humeur: '', piste: null, prochainePiste: 0, dernierePiste: '', fin: false,
  reglages: null
}

function atheriaSonsReglages() {
  if (ATHERIA_SONS.reglages) return ATHERIA_SONS.reglages
  var r = { ambiances: 1, accents: 1, musique_live: 1 }
  try {
    var lu = JsonIO.read(ATHERIA_SONS_FICHIER)
    if (lu) ['ambiances', 'accents', 'musique_live'].forEach(k => { if (lu[k] != null) r[k] = Math.max(0, Math.min(1, Number(lu[k]))) })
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

function atheriaSonsMusique(t) {
  var s = ATHERIA_SONS, mc = Client, sm = mc.getSoundManager()
  if (!s.humeur) return
  // la musique normale du jeu se tait pendant la soirée
  try {
    var mm = mc.getMusicManager(), sit = mc.getSituationalMusic()
    if (sit && mm.isPlayingMusic(sit)) mm.stopPlaying()
  } catch (e) { }
  if (s.piste && sm.isActive(s.piste)) return
  if (s.piste) {
    // piste finie : silence avant la suivante ; la musique de fin ne joue qu'une fois
    s.piste = null
    if (s.fin) { s.humeur = ''; s.fin = false; return }
    s.prochainePiste = t + Math.floor(atheriaSonsAleatoire(ATHERIA_SONS_BASE.silenceMin, ATHERIA_SONS_BASE.silenceMax))
    return
  }
  if (t < s.prochainePiste) return
  var liste = (ATHERIA_SONS_BASE.musiques[s.humeur] || []).filter(x => x != s.dernierePiste)
  if (!liste.length) liste = ATHERIA_SONS_BASE.musiques[s.humeur] || []
  if (!liste.length) { s.humeur = ''; return }
  var id = liste[Math.floor(Math.random() * liste.length)]
  s.dernierePiste = id
  s.piste = atheriaSonsJouer(id, 'MUSIC', atheriaSonsReglages().musique_live, 1, 0, 0, 0, true, false)
  if (!s.piste) s.humeur = ''
}

ClientEvents.tick(event => {
  var mc = Client, s = ATHERIA_SONS
  if (!mc.player || !mc.level) {
    s.zone = ''; s.humeur = ''; s.piste = null; s.fin = false
    return
  }
  var t = ++s.tick
  if (t % 20 == 0) {
    var p = mc.player
    s.dedans = !mc.level.canSeeSky(p.blockPosition().above())
  }
  try {
    atheriaSonsLit(t)
    atheriaSonsAccent(t, mc.player)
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
  s.zone = z
  s.prochainLit = 0
  s.dernierAccent = -1
  s.prochainAccent = s.tick + Math.floor(atheriaSonsAleatoire(300, 900))
}

// musique de soirée : m = tension, calme, course (début), fin (une piste puis rien), stop (plus rien après la piste en cours)
NetworkEvents.dataReceived('atheria_musique', event => { try { atheriaSonsRecuMusique(event) } catch (e) { console.error('[Atheria sons] ' + e) } })
function atheriaSonsRecuMusique(event) {
  var s = ATHERIA_SONS, m = String(event.data.getString('m') || '')
  if (m == 'stop') {
    // on laisse finir la piste en cours plutôt que de la couper net
    if (s.piste) s.fin = true
    else s.humeur = ''
    return
  }
  if (m == 'fin') {
    // une piste joue encore : elle finit normalement et sert de fin (jamais de musique coupée net) ;
    // sinon, la musique de fin, une fois
    if (s.piste) { s.fin = true; return }
    s.humeur = 'fin'; s.fin = true; s.prochainePiste = s.tick + 40
    return
  }
  console.info('[Atheria sons] musique de soirée : ' + m)
  if (!ATHERIA_SONS_BASE.musiques[m] || s.humeur == m) return
  s.humeur = m; s.fin = false; s.prochainePiste = s.tick + 60
}

// Mika 6/12 : « les zombies ne spawnent pas dans les zones sûres mais on entend quand même leurs sons ». Les cris
// viennent d'infectés restés dehors, au-delà de l'enceinte. En zone sûre (refuge), les cris d'ambiance des monstres
// qui ne sont pas tout près sont coupés ; un monstre à moins de 8 blocs (à la porte) s'entend toujours.
NativeEvents.onEvent('net.neoforged.neoforge.client.event.sound.PlaySoundEvent', event => {
  try {
    if (ATHERIA_SONS.zone != 'refuge') return
    var s = event.getSound()
    if (s == null || String(s.getSource()).toLowerCase() != 'hostile') return
    var id = String(s.getLocation())
    if (id.indexOf('ambient') < 0 && id.indexOf('growl') < 0 && id.indexOf('idle') < 0) return
    var p = Client.player
    if (!p) return
    var dx = s.getX() - p.getX(), dy = s.getY() - p.getY(), dz = s.getZ() - p.getZ()
    if (dx * dx + dy * dy + dz * dz > 64) event.setSound(null)
  } catch (e) { }
})
