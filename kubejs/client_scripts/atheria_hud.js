// Atheria - reçoit les affichages envoyés par le serveur (kubejs/server_scripts/atheria_hud.js) et les passe au mod atheria_hud.
var ATHERIA_HUD = null
try {
  ATHERIA_HUD = Java.loadClass('fr.atheria.hud.AtheriaHud')
} catch (e) {
  console.error('[Atheria HUD] mod absent : ' + e)
}

// Chapitres pas encore ouverts (HUD 1.1.20) : en gris dans le carnet de quêtes, avec leur date d'ouverture.
var ATHERIA_CHAPITRES = null
try {
  ATHERIA_CHAPITRES = Java.loadClass('fr.atheria.hud.Chapitres')
} catch (e) {
  console.warn('[Atheria HUD] chapitres en gris indisponibles (HUD plus ancien que 1.1.20) : ' + e)
}

// Avis de traque (HUD 1.1.21) : un HUD plus ancien ne connaît pas ce message, on ne le lui passe pas.
var ATHERIA_TRAQUE = null
try {
  ATHERIA_TRAQUE = Java.loadClass('fr.atheria.hud.Traque')
} catch (e) {
  console.warn('[Atheria HUD] avis de traque indisponibles (HUD plus ancien que 1.1.21) : ' + e)
}

// La base en 3D (HUD 1.1.51) : le modèle voyage en octets, à côté des chiffres.
var ATHERIA_BASE = null
try {
  ATHERIA_BASE = Java.loadClass('fr.atheria.hud.MaBase')
} catch (e) {
  console.warn('[Atheria HUD] base en 3D indisponible (HUD plus ancien que 1.1.51) : ' + e)
}

NetworkEvents.dataReceived('atheria_hud', event => {
  if (ATHERIA_HUD == null) return
  try {
    if (String(event.data.getString('t')) == 'chapitres') {
      if (ATHERIA_CHAPITRES != null) ATHERIA_CHAPITRES.recevoir(String(event.data.getString('ids')), String(event.data.getString('courts')), String(event.data.getString('quands')))
      return
    }
    if (/^(base|galerie)3d$/.test(String(event.data.getString('t')))) {
      if (ATHERIA_BASE != null) ATHERIA_BASE.recevoir(event.data)
      return
    }
    if (String(event.data.getString('t')) == 'traque' && ATHERIA_TRAQUE == null) return
    ATHERIA_HUD.recevoir(event.data)
  } catch (e) {
    console.error('[Atheria HUD] ' + e)
  }
})
