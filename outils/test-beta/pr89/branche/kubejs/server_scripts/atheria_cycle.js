// Atheria - journée de 15 min et nuit de 10 min en temps réel (Mika 6/12 ; avant : 30 et 20 min, retours bêta du 25/11).
// Vanilla : 24 000 ticks = 20 min (jour 0-12 000 = 10 min, nuit 12 000-24 000 = 10 min).
// Ici le cycle vanilla est coupé (doDaylightCycle false) et le serveur avance l'heure lui-même :
// le jour de 2 ticks tous les 3 (12 000 ticks en 15 min), la nuit au rythme normal (12 000 ticks en 10 min).
// L'heure reste une vraie heure Minecraft (getDayTime) : lunes, radio, hordes, saisons et lunes d'Enhanced Celestials
// la lisent comme avant. Les clients reçoivent l'heure chaque seconde : le soleil avance sans à-coup visible.
var CYCLE = { jourParTick: 2 / 3, nuitParTick: 1, debutNuit: 12000, reste: 0 }

ServerEvents.loaded(event => {
  event.server.runCommandSilent('gamerule doDaylightCycle false')
})

ServerEvents.tick(event => {
  var level = event.server.overworld()
  var t = level.getDayTime()
  CYCLE.reste += (t % 24000) < CYCLE.debutNuit ? CYCLE.jourParTick : CYCLE.nuitParTick
  if (CYCLE.reste < 1) return
  var n = Math.floor(CYCLE.reste)
  CYCLE.reste -= n
  level.setDayTime(t + n)
})
