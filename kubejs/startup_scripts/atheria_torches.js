// Atheria - torche éteinte (Mika 27/12). L'identifiant évite le mot « torch » exprès : atheria_mines.js y reconnaît une flamme.
StartupEvents.registry('item', event => {
  event.create('atheria:flambeau_eteint').displayName('Torche éteinte').texture('simple_burnout_torch:block/burnable_torch_unlit').maxStackSize(64)
})
