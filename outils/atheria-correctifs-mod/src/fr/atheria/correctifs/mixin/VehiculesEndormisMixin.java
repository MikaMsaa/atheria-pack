package fr.atheria.correctifs.mixin;

import fr.atheria.correctifs.SommeilVehicules;
import minecrafttransportsimulator.baseclasses.EntityManager;
import minecrafttransportsimulator.entities.components.AEntityA_Base;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// Voir SommeilVehicules : le tick d'un vehicule gare loin de tout joueur (et de ses pieces) est saute.
@Mixin(value = EntityManager.class, remap = false)
public abstract class VehiculesEndormisMixin {
    @Inject(method = "doTick", at = @At("HEAD"), cancellable = true)
    private static void atheria$sommeil(AEntityA_Base entite, CallbackInfo ci) {
        if (SommeilVehicules.dort(entite)) ci.cancel();
    }
}
